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

// What a folded question says: that it was answered; what was picked is
// the person's own message right under it.
export function foldedWords(t: TFunction): string {
  return t("chat.ask.answered");
}
