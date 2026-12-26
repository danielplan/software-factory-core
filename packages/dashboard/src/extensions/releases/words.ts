// The words of the line beside the number, and why a number typed cannot be
// released.

import type { TFunction } from "i18next";

import type { Bump, Problem, Why } from "./view";

type Words = TFunction;

const REASONS = {
  chosen: (t: Words) => t("releases.whyChosen"),
  declared: (t: Words, number: string) => t("releases.whyDeclared", { number }),
  first: (t: Words) => t("releases.first"),
  unknown: (t: Words) => t("releases.whyUnknown"),
  nothing: () => null,
};

export function reasonText(why: Why, t: Words, number: string): string | null {
  return why.kind === "said" ? why.text : REASONS[why.kind](t, number);
}

const BUMPS: Record<Exclude<Bump, "first">, (t: Words) => string> = {
  patch: (t) => t("releases.bumps.patch"),
  minor: (t) => t("releases.bumps.minor"),
  major: (t) => t("releases.bumps.major"),
};

export function bumpText(bump: Exclude<Bump, "first">, t: Words): string {
  return BUMPS[bump](t);
}

export function problemText(
  problem: Problem,
  last: string | null,
  declared: string | null,
  t: Words,
): string {
  if (problem === "not-declared" && declared)
    return t("releases.notDeclared", { declared });
  if (problem === "not-higher" && last)
    return t("releases.notHigher", { last });
  return t("releases.notANumber");
}
