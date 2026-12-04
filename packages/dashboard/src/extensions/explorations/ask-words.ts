// The words of Doodle's quick questions (ask-widget.tsx): what a tap sends
// to the chat as the person's message, and what a folded question says.

import type { TFunction } from "i18next";

import type { ExplorationPage } from "@/api/client";

export type Ask = NonNullable<
  ExplorationPage["talk"]["messages"][number]["ask"]
>;

// The words a pick sends: "about: answer", or the answers alone.
export function pickedWords(
  ask: Extract<Ask, { kind: "answers" }>,
  picked: string[],
): string {
  const words = picked.join(", ");
  return ask.about ? `${ask.about}: ${words}` : words;
}

// What a folded question says: what was picked, confirmed, or that they
// said it in their own words.
export function foldedWords(
  ask: Ask,
  answered: NonNullable<Ask["answered"]>,
  t: TFunction,
): string {
  if ("own" in answered) return t("chat.ask.answeredOwn");
  if (ask.kind === "confirm") return t("chat.ask.confirmed");
  return t("chat.ask.picked", { picked: answered.picked.join(", ") });
}
