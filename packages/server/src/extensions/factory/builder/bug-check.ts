// The feature check of a card that is a bug: besides the promises, it answers
// whether the cause was corrected or only covered up (finish.ts).

import { typeOf } from "../../../cards/cards.ts";
import type { BugCheck } from "./check-result.ts";

const SECTION = `## This card is a bug

Also answer whether the change corrects the cause or only covers it up, as \`bugs.md\` in the \`check-feature\` skill's folder says: \`cause\` in your finish. Your finish is refused without it.`;

// What the check is told about it; "" for another card.
export function bugSection(card: { labels: string[] }): string {
  return typeOf(card.labels) === "bug" ? SECTION : "";
}

// What its finish must answer; `again`: it sent the card back before.
export function bugCheck(
  card: { labels: string[] },
  again: boolean,
): { bug?: BugCheck } {
  return typeOf(card.labels) === "bug" ? { bug: { again } } : {};
}
