// What a question says in words, and whether two ask the same.

import type { Ask } from "@software-factory/core";

// A question's words, without its answers.
export function askWords(ask: Ask): string {
  if (ask.kind === "ready") return ask.lines.join("\n");
  if (ask.kind === "result") return ask.result.join("\n");
  return ask.kind === "confirm" ? ask.statement : ask.question;
}

const plain = (words: string) => words.trim().toLowerCase();

const labelsOf = (ask: Ask) =>
  ask.kind === "answers" ? ask.chips.map((chip) => chip.label).join("\n") : "";

// The same question, asked twice in one turn.
export function sameAsk(one: Ask, other: Ask): boolean {
  return (
    plain(askWords(one)) === plain(askWords(other)) ||
    (labelsOf(one) !== "" && labelsOf(one) === labelsOf(other))
  );
}

// The very question that is still open, its answers too: shown again it
// would stand in the talk twice. With other answers it is a changed one.
export function unchanged(one: Ask, other: Ask): boolean {
  return (
    plain(askWords(one)) === plain(askWords(other)) &&
    labelsOf(one) === labelsOf(other)
  );
}

// What Doodle is told of a question still open when its turn starts, which
// it cannot know by itself.
export function stillOpen(ask: Ask): string {
  return `(Still open under your earlier message: “${askWords(ask)}”. Don't ask it again in the same words. If their words answered it and you ask nothing new, say so with ask, kind answered.)`;
}
