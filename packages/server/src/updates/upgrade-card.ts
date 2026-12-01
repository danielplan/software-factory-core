// Putting the upgrade card in To do without ever making a second one. The
// board this factory last read can be behind: another computer, or this
// one before a restart, may already have made the card. So the board is
// read again from where it is tracked right before making it, and an open
// card with the same title is taken instead: moved to To do when it waits
// in the backlog, left where it is when it is already further along.

import type { Cards } from "../cards/cards.ts";

export async function placeUpgradeCard(
  cards: Cards,
  title: string,
  body: string,
  made: (issue: { number: number; url: string }) => void,
): Promise<unknown> {
  const open = (await cards.list())
    .filter((card) => !card.closed && card.title === title)
    .sort((a, b) => a.number - b.number)
    .at(0);
  if (!open) return cards.create(title, body, "todo", made);
  made({ number: open.number, url: open.url });
  if (open.stage === null || open.stage === "backlog")
    return cards.move(open.number, "todo");
  return undefined;
}

// The releases' `create`, on the board as it is now.
export function upgradeCardOn(cards: () => Cards) {
  return (
    title: string,
    body: string,
    made: (issue: { number: number; url: string }) => void,
  ) => placeUpgradeCard(cards(), title, body, made);
}

// The release a project's package.json pin names
// ("github:owner/name#release-0.14.2" → "0.14.2"), or null for any other pin.
export function pinnedRelease(pin: string | null): string | null {
  return pin ? (/#release-(\d+\.\d+\.\d+)$/.exec(pin)?.[1] ?? null) : null;
}
