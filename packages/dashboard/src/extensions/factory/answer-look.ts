// What a card in Review says to do next, in words and colour: the one answer
// on top of the opened card, and the small chip on the board card. Kept
// apart from the components so it is checked on its own. The check writes
// the sentence under the answer; for a card that has none (one from before
// the answers) it is worded from what was not seen.

import type { TFunction } from "i18next";

import type { CardPanel } from "../../api/schemas/factory.ts";
import type { Tint } from "./sign-look.ts";

export type Answer = NonNullable<CardPanel["answer"]>;
export type AnswerKind = Answer["kind"];

// The main button of each answer: Merge, Try it, "I tried it, it works",
// Check again, or Send back to the builder. Try it is the main one of Try
// this first when the project has a page to run (else "I tried it").
export type Main = "merge" | "try" | "tried" | "check-again" | "send-back";

export const LOOKS: Record<AnswerKind, { tint: Tint; main: Main }> = {
  ready: { tint: "green", main: "merge" },
  safe: { tint: "green", main: "merge" },
  "try-first": { tint: "amber", main: "try" },
  "check-again": { tint: "amber", main: "check-again" },
  broken: { tint: "red", main: "send-back" },
};

// Whether Merge, when pressed, asks first: not for the two answers where
// Merge is the main button.
export const asksBeforeMerge = (kind: AnswerKind): boolean =>
  LOOKS[kind].main !== "merge";

// One or two plain sentences: what is wrong or was not seen, and what could
// happen if it is merged anyway. `what`: the things not seen, in the
// product's words; `of`: how many promises the check listed.
export function sentenceOf(
  answer: Answer,
  what: string[],
  of: number | null,
  t: TFunction,
  language?: string,
): string {
  if (answer.say) return answer.say;
  if (answer.tried) return t("factory.answer.sayTried");
  if (answer.kind === "ready")
    return of ? t("factory.answer.sayReady", { count: of }) : "";
  if (what.length === 0) return "";
  const list = new Intl.ListFormat(language, { type: "conjunction" }).format(
    what.map((one) => one.replace(/[.:;!?]$/, "")),
  );
  return t("factory.answer.sayNotSeen", { what: list });
}
