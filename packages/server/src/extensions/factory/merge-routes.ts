// Merge, from the board: the owner's word that a card's work goes into
// main. It takes the card through the same steps as the builder's own merge:
// while the checked branch holds the newest main, those steps have nothing
// left to do and it merges at once. When main moved on, or its pull request
// clashes, the card goes back to To do with the merge ask: the builder
// brings in main, settles a clash, runs the checks and merges. Merge all
// does it for every card in Review, one after the other.

import type { Route } from "../../http.ts";
import { run } from "@software-factory/core";

import { branchOf, type Cards } from "../../cards/cards.ts";
import type { PullRequests } from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { notProvenIn } from "./builder/not-seen.ts";
import { MERGE_ASK } from "./builder/pull-requests.ts";

type Merged = { merged: number } | { moved: "todo" };

export function mergeRoutes(
  connected: () => { cards: Cards },
  codeHost: () => PullRequests,
  // Whether the card's pushed branch holds the newest main.
  holdsMain: (number: number) => Promise<boolean>,
): Record<string, Route> {
  return {
    "POST /api/kobble/factory/merge": async (body) => {
      const number = Number((body as { number?: unknown } | null)?.number);
      if (!Number.isInteger(number)) throw new Refused("Say which card.");
      const anyway = (body as { anyway?: unknown } | null)?.anyway === true;
      const merges = { cards: connected().cards, host: codeHost(), holdsMain };
      return await mergeOne(merges, number, anyway);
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
          const merges = { cards, host, holdsMain };
          const done = await mergeOne(merges, card.number);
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
  {
    cards,
    host,
    holdsMain,
  }: {
    cards: Cards;
    host: PullRequests;
    holdsMain: (number: number) => Promise<boolean>;
  },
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
  if (!pr.conflicting && (await holdsMain(number))) {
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

// Whether the card's branch, as pushed, holds the newest main: then what its
// checks passed on is what merging gives. False when that cannot be told,
// so the builder looks.
export async function branchHoldsMain(
  project: string,
  base: string,
  number: number,
): Promise<boolean> {
  const git = (...args: string[]) => run("git", ["-C", project, ...args]);
  try {
    await git("fetch", "--quiet", "origin");
    await git(
      "merge-base",
      "--is-ancestor",
      `origin/${base}`,
      `origin/${branchOf(number)}`,
    );
    return true;
  } catch {
    return false;
  }
}
