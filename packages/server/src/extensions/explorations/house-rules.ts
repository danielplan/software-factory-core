// The team's house rules. When the team keeps a point of the Expert's and
// says why, a short conversation (guide house-rules.md) reads the decisions
// so far and the house rules there are, and proposes a new rule only where
// the decisions show one: a reason the team gave, or the same kind of
// decision more than once. Only the team confirms a rule; one turned down
// stays, so it is not proposed again. The Expert looks with the confirmed
// ones.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Claude,
  HOUSE_RULE_BY,
  type HouseRule,
  type KobbleStore,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { decisionsOf, houseRulesOf, saveHouseRules } from "./expert-files.ts";
import { lastJson } from "./expert-prompt.ts";

const TIME_LIMIT_MS = 2 * 60_000;
// The decisions it reads: the latest ones.
const LATEST = 40;

const proposalsSchema = z.object({
  proposals: z
    .array(
      z.object({
        by: z.enum(HOUSE_RULE_BY),
        text: z.string().trim().min(1).max(200),
        from: z.array(z.string()).optional().default([]),
      }),
    )
    .max(3),
});

export async function proposeRules(on: {
  claude: Claude;
  project: string;
  store: () => KobbleStore;
}): Promise<void> {
  const store = on.store();
  const decisions = decisionsOf(store).decisions.slice(-LATEST);
  const rules = houseRulesOf(store).rules;
  const prompt = [
    "## What the team decided about the Expert's points, oldest first",
    ...decisions.map(
      (one) =>
        `- ${one.id} [${one.by}] ${one.what} → ${one.suggestion}: ${actWords(one.act, one.reason)}`,
    ),
    "",
    "## The house rules there are",
    ...(rules.length > 0
      ? rules.map((rule) => `- [${rule.by}, ${rule.state}] ${rule.text}`)
      : ["(none)"]),
  ].join("\n");
  const result = await on.claude
    .run({
      agent: "explorer",
      cwd: on.project,
      prompt,
      readOnly: true,
      tools: [],
      instructions: readFileSync(join(guidesFolder, "house-rules.md"), "utf8"),
      // A conversation of its own (the warm runner needs one).
      session: { id: randomUUID(), resume: false },
      once: true,
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => {},
    })
    .catch(() => null);
  if (!result?.ok) return;
  const parsed = proposalsSchema.safeParse(lastJson(result.text));
  if (!parsed.success) return;
  const now = houseRulesOf(on.store()).rules;
  const known = new Set(decisions.map((one) => one.id));
  const texts = new Set(now.map((rule) => rule.text.toLowerCase()));
  const added = new Date().toISOString();
  const fresh: HouseRule[] = parsed.data.proposals
    .filter((one) => !texts.has(one.text.toLowerCase()))
    .map((one, at) => ({
      id: `H-${String(now.length + at + 1)}`,
      by: one.by,
      text: one.text,
      state: "proposed",
      from: one.from.filter((id) => known.has(id)),
      added,
    }));
  if (fresh.length > 0)
    saveHouseRules(on.store(), { rules: [...now, ...fresh] });
}

function actWords(act: string, reason?: string): string {
  if (act === "do" || act === "fix") return "they let the Expert do it";
  if (act === "open") return "they opened it again (before the Expert)";
  return reason ? `they kept it as it is (why: ${reason})` : "they kept it";
}

export const RULE_ACTS = ["confirm", "reject", "change", "remove"] as const;

// The team confirms a proposed rule, turns it down, says it in its own
// words, or takes it away.
export function changeRule(
  store: KobbleStore,
  act: { rule: string; act: (typeof RULE_ACTS)[number]; text?: string },
): HouseRule[] {
  const rules = houseRulesOf(store).rules;
  const rule = rules.find((one) => one.id === act.rule);
  if (!rule) throw new Refused(`There is no house rule “${act.rule}”.`);
  const text = act.text?.trim();
  if (act.act === "change" && !text)
    throw new Refused("Say the rule in a few words.");
  const changed: Record<typeof act.act, HouseRule | null> = {
    confirm: { ...rule, state: "confirmed" },
    reject: { ...rule, state: "rejected" },
    change: { ...rule, text: text ?? rule.text, state: "confirmed" },
    remove: null,
  };
  const next = changed[act.act];
  const others = rules.filter((one) => one.id !== act.rule);
  const at = rules.indexOf(rule);
  return saveHouseRules(store, {
    rules: next ? rules.with(at, next) : others,
  }).rules;
}
