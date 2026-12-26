// What the Expert learns from the team, kept for the whole factory in
// kobble/reviewers/ (the reviewers' folder, kept as it was): what the team
// decided about its points (decisions.json, only ever added to) and the
// house rules (house-rules.json). Written whole each time, through a file beside it, so a
// half-written file is never read; each change also goes to the usage log
// when it is on.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import {
  type Decision,
  type Decisions,
  decisionsSchema,
  type HouseRule,
  type HouseRules,
  houseRulesSchema,
  type KobbleStore,
} from "@software-factory/core";
import { z } from "zod";

import { logged } from "../../kobble/logged-store.ts";
import {
  idOfRule,
  rulesWritten,
  writeRules,
} from "../../memory/house-rules-file.ts";
import { decisionEvent, houseRuleEvents } from "../../kobble/usage-log.ts";
import { Refused } from "../../refused.ts";

const reviewersFile = (store: KobbleStore, name: string) =>
  join(store.root, "reviewers", name);

// What the team decided about the Expert's points, oldest first.
export function decisionsOf(store: KobbleStore): Decisions {
  return readOr(reviewersFile(store, "decisions.json"), decisionsSchema, {
    decisions: [],
  });
}

// One more decision, added at the end; the ones before never change.
export function logDecision(
  store: KobbleStore,
  decision: Omit<Decision, "id" | "at">,
): Decision {
  const now = decisionsOf(store).decisions;
  const added: Decision = {
    id: `D-${String(now.length + 1)}`,
    at: new Date().toISOString(),
    ...decision,
  };
  write(
    reviewersFile(store, "decisions.json"),
    decisionsSchema,
    { decisions: [...now, added] },
    "The decisions",
  );
  logged(store, added.exploration, () => [decisionEvent(added)]);
  return added;
}

// The team's house rules, for every exploration. The confirmed ones are
// what the shared memory says (memory/house-rules-file.ts); the proposed and
// the turned down are only kept here.
export function houseRulesOf(store: KobbleStore): HouseRules {
  const kept = readOr(
    reviewersFile(store, "house-rules.json"),
    houseRulesSchema,
    { rules: [] },
  );
  const written = rulesWritten(dirname(store.root));
  if (written === null) return kept;
  const rest = kept.rules.filter((rule) => rule.state !== "confirmed");
  const confirmed = written.map(
    (text): HouseRule =>
      kept.rules.find(
        (rule) => rule.state === "confirmed" && rule.text === text,
      ) ?? {
        id: idOfRule(text),
        by: "all",
        text: text,
        state: "confirmed",
        from: [],
        added: new Date(0).toISOString(),
      },
  );
  return { rules: [...rest, ...confirmed] };
}

export function saveHouseRules(
  store: KobbleStore,
  rules: HouseRules,
): HouseRules {
  const before = houseRulesOf(store);
  const saved = write(
    reviewersFile(store, "house-rules.json"),
    houseRulesSchema,
    rules,
    "The house rules",
  );
  writeRules(
    dirname(store.root),
    saved.rules
      .filter((rule) => rule.state === "confirmed")
      .map((rule) => rule.text),
  );
  logged(store, null, () => houseRuleEvents(before, saved));
  return saved;
}

function readOr<T>(file: string, schema: z.ZodType<T>, none: T): T {
  if (!existsSync(file)) return none;
  try {
    const parsed = schema.safeParse(JSON.parse(readFileSync(file, "utf8")));
    return parsed.success ? parsed.data : none;
  } catch {
    return none;
  }
}

function write<T>(
  file: string,
  schema: z.ZodType<T>,
  data: T,
  name: string,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new Refused(`${name} does not fit: ${z.prettifyError(parsed.error)}`);
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${String(process.pid)}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(parsed.data, null, 2)}\n`);
  renameSync(temporary, file);
  return parsed.data;
}
