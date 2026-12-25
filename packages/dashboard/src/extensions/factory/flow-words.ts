// What the arrows and endings of the build line say, in the language shown.
// The words of the core's own line are in the catalogue (factory.flow.when);
// a step a team or an extension adds shows the words it gave.

import type { TFunction } from "i18next";

import type { FlowLabel } from "./flow-layout";

// The words the core's line uses (server: factory/flow-steps.ts), each by
// its key in the catalogue.
export const WHEN = {
  conflict: "conflict",
  red: "red",
  broken: "broken",
  "code changed since its tests": "codeChanged",
  "not tested as it is": "notTested",
  yes: "yes",
  no: "no",
  merged: "merged",
  "not merged": "notMerged",
  "only your Merge": "onlyYourMerge",
  "every other card": "everyOtherCard",
  "nothing to change": "nothingToChange",
  "already merged": "alreadyMerged",
  "upgraded already": "upgradedAlready",
  "already done": "alreadyDone",
  "the card is unclear": "cardUnclear",
} as const;

type Known = keyof typeof WHEN;

const isKnown = (when: string): when is Known => Object.hasOwn(WHEN, when);

export function whenWords(when: string, t: TFunction): string {
  return isKnown(when) ? t(`factory.flow.when.${WHEN[when]}`) : when;
}

// An arrow's label: what happened, how often at most, and where the card
// ends after that.
export function labelWords(label: FlowLabel, t: TFunction): string {
  const rounds = label.rounds === null ? "" : `, ≤${String(label.rounds)}`;
  const words = [`${whenWords(label.when, t)}${rounds}`];
  if (label.then) {
    const to = t(`factory.columns.${label.then}`);
    words.push(t("factory.flow.then", { to }));
  }
  return words.join(", ");
}
