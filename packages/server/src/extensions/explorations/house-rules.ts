// The team's house rules: what they decided should always hold, which the
// Expert looks with. Settings shows them, changes and takes them away.

import type { HouseRule, KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { houseRulesOf, saveHouseRules } from "./expert-files.ts";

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
