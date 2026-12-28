// Asking the Expert from a button (under Doodle's question, on a card of the
// board, at a part of the plan), and the team's house rules (Settings):
// reading, changing or taking one away. Asking adds no message in the
// person's name.

import type { KobbleStore } from "@software-factory/core";

import { field, optionalText } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import { changeable } from "./actions.ts";
import { houseRulesOf } from "./expert-files.ts";
import { changeRule, RULE_ACTS } from "./house-rules.ts";
import type { ExplorationTalks } from "./talks.ts";

export function expertRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  talks: ExplorationTalks,
): Record<string, Route> {
  return {
    "POST /api/kobble/explorations/expert/ask": button((body) => {
      const { id } = changeable(store(), field(body, "id"));
      const ask = optionalText(body, "ask");
      const thing = optionalText(body, "thing");
      const title = optionalText(body, "title");
      void talks.expert.ask(id, {
        words: field(body, "words"),
        ...(ask ? { ask } : {}),
        ...(thing ? { thing } : {}),
        ...(title ? { title } : {}),
      });
    }),
    "GET /api/kobble/explorations/house-rules": () => houseRulesOf(store()),
    "POST /api/kobble/explorations/house-rule": button((body) => ({
      rules: changeRule(store(), {
        rule: field(body, "rule"),
        act: ruleActOf(field(body, "act")),
        ...(optionalText(body, "text") ? { text: field(body, "text") } : {}),
      }),
    })),
  };
}

function ruleActOf(act: string): (typeof RULE_ACTS)[number] {
  const found = RULE_ACTS.find((one) => one === act);
  if (!found)
    throw new Refused(`Do what with the rule? ${RULE_ACTS.join(", ")}.`);
  return found;
}
