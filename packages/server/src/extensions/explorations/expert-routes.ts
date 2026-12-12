// The Expert's buttons in the chat: Do it, Leave it (with an optional
// reason) and Why? on a point, and Keep and Undo on the label of a thing it
// changed; whether it jumps in by itself (the switch
// under the chat); and the team's house rules (Settings, and a proposed
// one in the chat): reading them, confirming, turning down, changing or
// taking one away.

import type { KobbleStore } from "@software-factory/core";

import { field, optionalText } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import {
  decideChange,
  doPoint,
  keepPoint,
  type PointActs,
  whyPoint,
} from "./expert-acts.ts";
import { houseRulesOf, saveExpertSettings } from "./expert-files.ts";
import { changeRule, RULE_ACTS } from "./house-rules.ts";

export function expertRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  acts: () => PointActs,
): Record<string, Route> {
  const point = (body: unknown) => field(body, "point");
  return {
    "POST /api/kobble/explorations/expert/do": button((body) => {
      doPoint(acts(), field(body, "id"), point(body));
    }),
    "POST /api/kobble/explorations/expert/keep-change": button((body) => {
      decideChange(
        acts(),
        field(body, "id"),
        point(body),
        field(body, "thing"),
        "kept",
      );
    }),
    "POST /api/kobble/explorations/expert/undo": button((body) => {
      decideChange(
        acts(),
        field(body, "id"),
        point(body),
        field(body, "thing"),
        "undone",
      );
    }),
    "POST /api/kobble/explorations/expert/keep": button((body) => {
      keepPoint(
        acts(),
        field(body, "id"),
        point(body),
        optionalText(body, "reason"),
      );
    }),
    "POST /api/kobble/explorations/expert/why": button((body) => {
      whyPoint(acts(), field(body, "id"), point(body));
    }),
    "POST /api/kobble/explorations/expert/jumps-in": button((body) => ({
      settings: saveExpertSettings(store(), {
        speakUp: (body as { on?: unknown } | null)?.on === true,
      }),
    })),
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
