// What to try on a card, as short steps: the lines its page leaves open, with
// what is written under each, so the owner is asked for no more than that.

import type { PageLine } from "../../../page-view.ts";

export type TryStep = {
  // Its place in the list; the page keeps the owner's answers by it.
  id: number;
  what: string;
  doIt: string;
};

export function stepsOf(lines: readonly PageLine[]): TryStep[] {
  return lines
    .filter((line) => !line.ok)
    .map((line, id) => ({
      id,
      what: line.text,
      doIt: line.body || line.text,
    }));
}

// The owner's words for a step that does not work, as the change to make.
export function stepFailed(step: TryStep, words: string): string {
  return `Trying the card's version, this did not work: ${step.what}.\n\nWhat the page says of it: ${step.doIt}\n\nWhat the owner saw: ${words.trim()}`;
}
