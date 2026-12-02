// What the reviewers' looks are told as: what Doodle hears of a look, and
// a note the team wants fixed, said to Doodle as their words.

import type { Review, ReviewNote } from "@software-factory/core";

import { REVIEWER_NAMES } from "./review-prompt.ts";

// " to B", " at B" or nothing: the thing a look was called to.
export function toWords(review: Review, word: string): string {
  return review.on ? ` ${word} ${review.on}` : "";
}

// What Doodle hears of a look, with the team's next words.
export function heardWords(review: Review): string {
  const notes = review.notes.map(noteWords).join(" ");
  if (review.by === "test")
    return `got the test user's try of ${review.on ?? "a prototype"} (${review.id}): ${review.said ?? ""} What they ran into: ${notes} These are notes on the prototype now; when the topic at hand is settled, take up the first open one in a line, and let the team decide`;
  const count = review.notes.length;
  return `got the ${REVIEWER_NAMES[review.by]}'s look${toWords(review, "at")} (${review.id}), with ${String(count)} note${count === 1 ? "" : "s"}: ${notes} The notes are on the board; when the topic at hand is settled, take up the first open one in a line, and let the team decide`;
}

function noteWords(note: ReviewNote): string {
  const then = note.suggestion ? ` → ${note.suggestion}` : "";
  return `${String(note.n)}. ${note.what}${then}`;
}

// A note the team wants fixed, said to Doodle as their words.
export function fixWords(review: Review, note: ReviewNote): string {
  return `Please fix note ${String(note.n)} of the ${REVIEWER_NAMES[review.by]}${toWords(review, "on")}: ${note.where}: ${note.what}${suggestionWords(note)} (A change to a prototype goes to the maker; a change to the plan goes on the card.)`;
}

// A tech or product note the team keeps as it is, said to Doodle as their
// words: it goes on the plan card's Tech or Product part as a decision
// taken knowingly, with their reason and when to look at it again.
export function keptWords(review: Review, note: ReviewNote): string {
  const reason = note.reason ? ` Our reason: ${note.reason}` : "";
  const again = note.fineIf ? ` It is fine as long as ${note.fineIf}.` : "";
  return `We keep note ${String(note.n)} of the ${REVIEWER_NAMES[review.by]} as it is: ${note.what}${reason}${again} Write it on the plan card's ${review.by === "product" ? "Product" : "Tech"} part as a decision we took knowingly, with when to look at it again; don't change the plan otherwise.`;
}

function suggestionWords(note: ReviewNote): string {
  return note.suggestion ? ` Its suggestion: ${note.suggestion}` : "";
}
