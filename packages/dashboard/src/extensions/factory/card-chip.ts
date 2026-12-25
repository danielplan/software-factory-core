// The one small chip a board card shows when it is in a special case (the
// column already names its stage, so a plain card shows none): building (the
// step it is on, "All tests 4 min"), a
// question for the owner, paused, held, stuck, something not seen (Review),
// a pull request that clashes with main, the owner's hint with the builder, waiting for the new Kobble,
// a hand-off that did not finish. Kept apart from the component so it is
// checked on its own.

import type { TFunction } from "i18next";

import type { BuildSign } from "../../api/schemas/build-sign.ts";
import type { FactoryCard } from "../../api/schemas/factory.ts";
import { LOOKS, sentenceOf } from "./answer-look.ts";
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
  | "ready"
  | "safe"
  | "try-first"
  | "check-again"
  | "broken"
  | "hint"
  | "waiting"
  | "unfinished";

export type Chip = {
  kind: ChipKind;
  tint: Tint;
  // One or two words: "All tests 4 min", "Clash", "Hint sent".
  label: string;
  // The label in its two parts: the words (in the chip's weight) and what
  // goes with them, lighter and set apart by space (the minutes).
  parts: { main: string; rest: string | null };
  // The whole sentence, for the hover.
  title: string;
};

// A chip from its words (and what goes lighter beside them).
function chip(
  kind: ChipKind,
  tint: Tint,
  main: string,
  title: string,
  rest: string | null = null,
): Chip {
  return {
    kind,
    tint,
    label: rest === null ? main : `${main} ${rest}`,
    parts: { main, rest },
    title,
  };
}

// Whole minutes since a time, at least 1 once it has begun; null when the
// time is not known.
export function minutesSince(iso: string | null, now: number): number | null {
  if (iso === null) return null;
  const started = Date.parse(iso);
  if (Number.isNaN(started)) return null;
  return Math.max(1, Math.floor((now - started) / 60_000));
}

// What a build says: the step it is on ("All tests", or "Building" before the
// first one begins) and the minutes of that step, lighter. The sessions of a
// long step are in the panel's sentence, not here.
function buildingParts(
  sign: BuildSign,
  minutes: number | null,
  t: TFunction,
  stepName: (name: string) => string,
): Chip["parts"] {
  return {
    main: sign.step ? stepName(sign.step) : t("factory.chip.building"),
    rest: minutes === null ? null : t("factory.chip.minutes", { minutes }),
  };
}

// The sign's own words: a pause's line ("Paused: Claude's usage limit, it
// carries on by itself at about 17:45") is a sentence, so the chip says
// "Paused" and the hover the rest.
function signParts(
  sign: BuildSign,
  words: string,
  minutes: number | null,
  t: TFunction,
  stepName: (name: string) => string,
): Chip["parts"] {
  if (sign.state === "building")
    return buildingParts(sign, minutes, t, stepName);
  if (sign.state === "paused")
    return { main: t("factory.sign.paused"), rest: null };
  return { main: words, rest: null };
}

// Something not seen on a card in Review: yellow, says how much ("1 of 10
// not seen"), and Merge asks first.
function notSeenChip(
  seen: NonNullable<FactoryCard["notSeen"]>,
  t: TFunction,
): Chip {
  const { count, of } = seen;
  const label =
    of === null
      ? t("factory.chip.notSeenAlone", { count })
      : t("factory.chip.notSeen", { count, of });
  return chip("not-proven", "amber", label, t("factory.card.notSeenWhy"));
}

// A card in Review with an answer: the answer in a few words, in its colour,
// and its sentence for the hover (the opened card says it whole).
function answerChip(
  seen: NonNullable<FactoryCard["notSeen"]>,
  answer: NonNullable<NonNullable<FactoryCard["notSeen"]>["answer"]>,
  t: TFunction,
): Chip {
  const sentence = sentenceOf(answer, seen.line ? [seen.line] : [], seen.of, t);
  return chip(
    answer.kind,
    LOOKS[answer.kind].tint,
    t(`factory.answer.chip.${answer.kind}`),
    sentence || t(`factory.answer.${answer.kind}`),
  );
}

// The chip of a card in Review: its answer, else how much was not seen.
function reviewChip(
  seen: NonNullable<FactoryCard["notSeen"]>,
  t: TFunction,
): Chip {
  return seen.answer ? answerChip(seen, seen.answer, t) : notSeenChip(seen, t);
}

// The card's chip, or none for a plain card. A build sign comes first (what
// the builder does says the most), then the card's own marks. `stepName` says
// a step's name in the language shown (step-names.ts).
export function chipOf(
  card: FactoryCard,
  building: boolean,
  t: TFunction,
  now: number = Date.now(),
  stepName: (name: string) => string = (name) => name,
): Chip | null {
  // Its merge line says where it is (merging-line.tsx).
  if (card.merging) return null;
  const sign = card.sign;
  if (sign) {
    const words = signWords(sign, t);
    const parts = signParts(
      sign,
      words.label,
      minutesSince(sign.since, now),
      t,
      stepName,
    );
    return chip(
      sign.state,
      // Built on another computer: nothing to watch here, so it is grey.
      sign.state === "building" && !sign.here ? "grey" : words.tint,
      parts.main,
      `${words.why} (${words.where})`,
      parts.rest,
    );
  }
  if (building) {
    const label = t("factory.chip.building");
    return chip("building", "blue", label, label);
  }
  if (card.notSeen) return reviewChip(card.notSeen, t);
  if (card.conflict)
    return chip(
      "clash",
      "red",
      t("factory.chip.clash"),
      t("factory.prStates.conflict"),
    );
  return markChip(card, t);
}

// The card's own marks that are left: a hint sent, waiting, unfinished.
function markChip(card: FactoryCard, t: TFunction): Chip | null {
  if (card.hint)
    return chip(
      "hint",
      "blue",
      t("factory.chip.hint"),
      t("factory.card.hintWithBuilder"),
    );
  if (card.waitsForKobble)
    return chip(
      "waiting",
      "grey",
      t("factory.chip.waiting"),
      t("factory.card.waitsForKobbleWhy"),
    );
  if (card.unfinished)
    return chip(
      "unfinished",
      "red",
      t("factory.chip.unfinished"),
      t("factory.card.unfinishedWhy"),
    );
  return null;
}
