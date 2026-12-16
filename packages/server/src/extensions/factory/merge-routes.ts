// Merge, from the board: the owner's word that a card's work goes into
// main. It merges at once when it can. When its pull request clashes, or
// GitHub will not merge it as it is (main moved on), the card goes back to
// To do with the merge ask: the builder brings in main, settles the clash
// and merges by itself once every check passes. Merge all does it for every
// card in Review, one after the other.

import type { Route } from "../../http.ts";
import { branchOf, type Cards } from "../../cards/cards.ts";
import type { PullRequests } from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { notProvenIn } from "./builder/not-seen.ts";
import { MERGE_ASK } from "./builder/pull-requests.ts";

type Merged = { merged: number } | { moved: "todo" };

export function mergeRoutes(
  connected: () => { cards: Cards },
  codeHost: () => PullRequests,
): Record<string, Route> {
  return {
    "POST /api/kobble/factory/merge": async (body) => {
      const number = Number((body as { number?: unknown } | null)?.number);
      if (!Number.isInteger(number)) throw new Refused("Say which card.");
      const anyway = (body as { anyway?: unknown } | null)?.anyway === true;
      return await mergeOne(connected().cards, codeHost(), number, anyway);
    },
    "POST /api/kobble/factory/merge-all": async () => {
      const { cards } = connected();
      const host = codeHost();
      const review = (await cards.list()).filter(
        (card) => card.stage === "review" && !card.closed,
      );
      const merged: number[] = [];
      const resolving: number[] = [];
      const refused: { number: number; why: string }[] = [];
      for (const card of review) {
        try {
          const done = await mergeOne(cards, host, card.number);
          if ("merged" in done) merged.push(card.number);
          else resolving.push(card.number);
        } catch (error) {
          if (!(error instanceof Refused)) throw error;
          refused.push({ number: card.number, why: error.message });
        }
      }
      return { merged, resolving, refused };
    },
  };
}

// The lines of what was not seen, each ended by a full stop, as one text.
const sentences = (lines: string[]) =>
  lines.map((line) => line.replace(/[.:;!?]$/, "") + ".").join(" ");

// One card: merged now, or back to To do with the merge ask.
export async function mergeOne(
  cards: Cards,
  host: PullRequests,
  number: number,
  anyway = false,
): Promise<Merged> {
  if (!host.merge)
    throw new Refused("Merge it where the code lives, on its own page.");
  if (!anyway) {
    const unproven = notProvenIn((await cards.show(number)).comments);
    if (unproven.length > 0)
      throw new Refused(
        `#${String(number)} has something not seen: ${sentences(unproven)} Look at it yourself, then merge it anyway.`,
      );
  }
  const pr = await host.find(branchOf(number));
  if (pr?.state !== "OPEN" || pr.draft)
    throw new Refused(`#${String(number)} has no pull request ready to merge.`);
  if (!pr.conflicting) {
    try {
      await host.merge(pr.number);
      return { merged: pr.number };
    } catch (error) {
      // GitHub would not merge it as it is: the builder settles it.
      if (!(error instanceof Refused)) throw error;
    }
  }
  await cards.comment(number, MERGE_ASK);
  await cards.move(number, "todo");
  return { moved: "todo" };
}
