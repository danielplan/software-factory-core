// The one small chip a board card shows when it is in a special case (the
// column already names its stage, so a plain card shows none): building, a
// question for the owner, paused, held, stuck, something not proven (Review),
// a pull request that clashes with main, the owner's hint with the builder, waiting for the new Kobble,
// a hand-off that did not finish. Kept apart from the component so it is
// checked on its own.

import type { TFunction } from "i18next";

import type { FactoryCard } from "../../api/schemas/factory.ts";
import { signWords, type Tint } from "./sign-look.ts";

export type ChipKind =
  | "building"
  | "asks"
  | "paused"
  | "held"
  | "stuck"
  | "no-sign"
  | "clash"
  | "not-proven"
  | "hint"
  | "waiting"
  | "unfinished";

export type Chip = {
  kind: ChipKind;
  tint: Tint;
  // One or two words: "Building · 6 min", "Clash", "Hint sent".
  label: string;
  // The whole sentence, for the hover.
  title: string;
};

// Whole minutes since a time, at least 1 once it has begun; null when the
// time is not known.
export function minutesSince(iso: string | null, now: number): number | null {
  if (iso === null) return null;
  const started = Date.parse(iso);
  if (Number.isNaN(started)) return null;
  return Math.max(1, Math.floor((now - started) / 60_000));
}

// "Building · 6 min" for a build that began; the sign's own words else.
function signLabel(
  state: ChipKind,
  words: string,
  minutes: number | null,
  t: TFunction,
): string {
  // A pause's own line ("Paused: Claude's usage limit · carries on by itself
  // at about 17:45") is a sentence: the chip says "Paused", the hover the rest.
  if (state === "paused") return t("factory.sign.paused");
  if (state !== "building") return words;
  return minutes === null
    ? t("factory.chip.building")
    : t("factory.chip.buildingFor", { minutes });
}

// Something not proven on a card in Review: yellow, and Merge asks first.
const notProvenChip = (t: TFunction): Chip => ({
  kind: "not-proven",
  tint: "amber",
  label: t("factory.chip.notProven"),
  title: t("factory.card.notProvenWhy"),
});

// The card's chip, or none for a plain card. A build sign comes first (what
// the builder does says the most), then the card's own marks.
export function chipOf(
  card: FactoryCard,
  building: boolean,
  t: TFunction,
  now: number = Date.now(),
): Chip | null {
  const sign = card.sign;
  if (sign) {
    const words = signWords(sign, t);
    const minutes = minutesSince(sign.since, now);
    return {
      kind: sign.state,
      tint: words.tint,
      label: signLabel(sign.state, words.label, minutes, t),
      title: `${words.why} (${words.where})`,
    };
  }
  if (building)
    return {
      kind: "building",
      tint: "blue",
      label: t("factory.chip.building"),
      title: t("factory.chip.building"),
    };
  if (card.notProven) return notProvenChip(t);
  if (card.conflict)
    return {
      kind: "clash",
      tint: "red",
      label: t("factory.chip.clash"),
      title: t("factory.prStates.conflict"),
    };
  if (card.hint)
    return {
      kind: "hint",
      tint: "blue",
      label: t("factory.chip.hint"),
      title: t("factory.card.hintWithBuilder"),
    };
  if (card.waitsForKobble)
    return {
      kind: "waiting",
      tint: "grey",
      label: t("factory.chip.waiting"),
      title: t("factory.card.waitsForKobbleWhy"),
    };
  if (card.unfinished)
    return {
      kind: "unfinished",
      tint: "red",
      label: t("factory.chip.unfinished"),
      title: t("factory.card.unfinishedWhy"),
    };
  return null;
}
