// What Doodle hears of the Expert, with the team's next words (it takes no
// turn for it), and what it is told when the team presses Fix it on a point
// that no prototype can take.

import type { ExpertPoint } from "@software-factory/core";

// A point the Expert posted in the chat.
export function pointNote(what: string, point: ExpertPoint): string {
  const asked = point.asked ? `, asked "${point.asked}",` : "";
  const smaller =
    point.smaller.length > 0
      ? `, with ${String(point.smaller.length)} smaller notes folded under it`
      : "";
  return `the Expert${asked} posted in the chat (${point.area}): ${what} → ${point.todo}${smaller}. The team decides with Fix it, Keep it or Why?: do not repeat the point. When it depends on an idea the team may not know, explain that idea on the board with a concept card (explain_concept)`;
}

// The team pressed Fix it, and Tinker has the change.
export function fixedNote(what: string, prototype: string): string {
  return `the team pressed Fix it on the Expert's point "${what}": Tinker is changing prototype ${prototype}; do not pass it on again`;
}

// The team pressed Fix it on a point about the plan, not a prototype: said
// to Doodle as their words.
export function fixWords(what: string, point: ExpertPoint): string {
  return `Please fix the Expert's point: ${what} What to do: ${point.todo} (A change to a prototype goes to Tinker; a change to the plan goes on the card.)`;
}

// The team kept a point as it is.
export function keptNote(what: string, point: ExpertPoint): string {
  const reason = point.reason ? ` (why: ${point.reason})` : "";
  return `the team kept the Expert's point "${what}" as it is${reason}; when it is about tech or the product, write it on the plan card's part as a decision taken knowingly, without changing the plan otherwise`;
}
