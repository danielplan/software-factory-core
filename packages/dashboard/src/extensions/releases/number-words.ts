// The words beside the coming release's number: how it goes up, the
// reason, and why a number typed cannot be released.

import type { TFunction } from "i18next";

import type { Bump, problemWith, Why } from "./view";

type Words = TFunction;

const REASONS = {
  declared: (t: Words, number: string) => t("releases.whyDeclared", { number }),
  first: (t: Words) => t("releases.first"),
  unknown: (t: Words) => t("releases.whyUnknown"),
  nothing: () => null,
};

// The words of the line beside the number.
export function reasonText(why: Why, t: Words, number: string): string | null {
  if (why.kind === "said") return why.text;
  if (why.kind === "chosen")
    return t("releases.whyChosen", { suggested: why.suggested });
  return REASONS[why.kind](t, number);
}

const BUMPS: Record<Exclude<Bump, "first">, (t: Words) => string> = {
  patch: (t) => t("releases.bumps.patch"),
  minor: (t) => t("releases.bumps.minor"),
  major: (t) => t("releases.bumps.major"),
};

export function bumpText(bump: Exclude<Bump, "first">, t: Words): string {
  return BUMPS[bump](t);
}

// Why the number typed cannot be released, in words.
export function problemText(
  problem: NonNullable<ReturnType<typeof problemWith>>,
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
