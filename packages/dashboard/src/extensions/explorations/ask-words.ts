// The words of Doodle's quick questions (ask-widget.tsx): what a tap sends
// to the chat as the person's message, and what a folded question says.

import type { TFunction } from "i18next";

import type { ExplorationPage } from "@/api/client";

export { pickedWords } from "../../../../core/src/kobble/ask.ts";

export type Ask = NonNullable<
  ExplorationPage["talk"]["messages"][number]["ask"]
>;

// What a folded question says: that it was answered; what was picked is
// the person's own message right under it.
export function foldedWords(t: TFunction): string {
  return t("chat.ask.answered");
}
