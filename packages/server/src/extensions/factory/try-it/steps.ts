// What to try on a card, as short steps: what to do, what should be seen. They
// are what the feature check could not see (its Proof's promises not proven,
// with their `Try it` and `Should see` lines), so the owner is asked for no
// more than that.

import type { NotSeenItem } from "../builder/protocol.ts";

export type TryStep = {
  // Its place in the list; the page keeps the owner's answers by it.
  id: number;
  what: string;
  doIt: string;
  see: string;
};

export function stepsOf(items: readonly NotSeenItem[]): TryStep[] {
  return items.map((item, id) => ({
    id,
    what: item.what,
    doIt: item.tryIt || item.what,
    see: item.see ?? "",
  }));
}

// The owner's words for a step that does not work, as the change to make.
export function stepFailed(step: TryStep, words: string): string {
  const see = step.see ? `\nWhat it should show: ${step.see}` : "";
  return `Trying the card's version, this did not work: ${step.what}.\n\nWhat to do: ${step.doIt}${see}\n\nWhat the owner saw: ${words.trim()}`;
}
