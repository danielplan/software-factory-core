// A card the factory files by itself, unless one with that title is open.

import type { Cards } from "../../../cards/cards.ts";

export async function fileOnce(
  cards: Cards,
  card: { title: string; text: string; stage: "backlog" | "todo" },
  onActivity: (line: string) => void,
): Promise<void> {
  const { title, text, stage } = card;
  try {
    const known = (await cards.list()).some(
      (one) => one.title === title && !one.closed,
    );
    if (!known) await cards.create(title, text, stage);
  } catch (error) {
    onActivity(
      `The card "${title}" could not be filed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
