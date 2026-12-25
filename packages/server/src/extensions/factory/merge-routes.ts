// Merge, Resolve and Stop, from the board (and Sprocket, and `card merge`).
// Merge is the owner's word that a card's work goes into main. A card whose
// branch holds the newest main, with all tests passed on it, is merged at
// once. Otherwise a merge job starts (builder/merge-run.ts): it brings main
// in, settles a clash, runs all tests and merges, while the card stays in
// Review. Resolve is the same without merging.

import type { Route } from "../../http.ts";

import { branchOf, type Cards } from "../../cards/cards.ts";
import type { PullRequests } from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { codeOf } from "./builder/kept.ts";
import { holdsNewestMain } from "./builder/merge-step.ts";
import type { MergeQueue } from "./builder/merge-queue.ts";
import { reviewedIn } from "./builder/review-note.ts";
import { provenOf } from "./builder/page.ts";

type Started = { merged: number } | { merging: true; after: number | null };

export type MergeQueueing = Pick<
  MergeQueue,
  "add" | "busy" | "has" | "stop" | "of"
>;

export type Merges = {
  cards: Cards;
  host: PullRequests;
  queue: MergeQueueing;
  // Whether the card's pushed branch holds the newest main and all tests
  // passed on it, so it is merged as it is.
  ready: (number: number) => Promise<boolean>;
  // Takes the card for this computer; refused when another has it.
  take: (number: number) => Promise<void>;
};

export function mergeRoutes(
  connected: () => { cards: Cards },
  codeHost: () => PullRequests,
  merges: () => Pick<Merges, "queue" | "take">,
  ready: Merges["ready"],
): Record<string, Route> {
  const all = (): Merges => ({
    cards: connected().cards,
    host: codeHost(),
    ready,
    ...merges(),
  });
  return {
    "POST /api/kobble/factory/merge": async (body) => {
      const anyway = (body as { anyway?: unknown } | null)?.anyway === true;
      return await mergeOne(all(), numberOf(body), anyway);
    },
    "POST /api/kobble/factory/resolve": async (body) =>
      await resolveOne(all(), numberOf(body)),
    "POST /api/kobble/factory/merge/stop": (body) => {
      const number = numberOf(body);
      merges().queue.stop(number);
      return { stopped: number };
    },
  };
}

function numberOf(body: unknown): number {
  const number = Number((body as { number?: unknown } | null)?.number);
  if (!Number.isInteger(number)) throw new Refused("Say which card.");
  return number;
}

// The open lines, each ended by a full stop, as one text.
const sentences = (lines: string[]) =>
  lines.map((line) => line.replace(/[.:;!?]$/, "") + ".").join(" ");

// The card's open pull request, ready to be worked on.
async function openPullRequest(
  { cards, host }: Merges,
  number: number,
): Promise<{ number: number; conflicting: boolean }> {
  const card = await cards.show(number);
  if (card.stage === "doing" || card.stage === "todo")
    throw new Refused(`#${String(number)} is not in Review.`);
  const pr = await host.find(branchOf(number));
  if (pr?.state !== "OPEN" || pr.draft)
    throw new Refused(`#${String(number)} has no pull request ready to merge.`);
  return { number: pr.number, conflicting: pr.conflicting ?? false };
}

// Refused for a card Try it says is broken; with something open on its page,
// only the person who says so anyway merges it.
async function mayMerge(
  cards: Merges["cards"],
  number: number,
  anyway: boolean,
): Promise<void> {
  const reviewed = reviewedIn((await cards.show(number)).comments);
  if (reviewed?.word === "broken")
    throw new Refused(
      `Try it says #${String(number)} is broken: ask for a change.`,
    );
  const open = provenOf(reviewed?.page ?? null)?.open ?? [];
  if (!anyway && open.length > 0)
    throw new Refused(
      `#${String(number)} has something not proven: ${sentences(open)} Look at it yourself, then merge it anyway.`,
    );
}

// One card: merged now, or a merge job started.
export async function mergeOne(
  merges: Merges,
  number: number,
  anyway = false,
): Promise<Started> {
  const { cards, host, queue, ready } = merges;
  if (!host.merge)
    throw new Refused("Merge it where the code lives, on its own page.");
  await mayMerge(cards, number, anyway);
  if (queue.has(number)) return queued(merges, number, true);
  const pr = await openPullRequest(merges, number);
  if (!queue.busy() && !pr.conflicting && (await ready(number))) {
    try {
      await host.merge(pr.number);
      return { merged: pr.number };
    } catch (error) {
      // The code host would not merge it as it is: the job settles it.
      if (!(error instanceof Refused)) throw error;
    }
  }
  return queued(merges, number, true);
}

export async function resolveOne(
  merges: Merges,
  number: number,
): Promise<Started> {
  if (!merges.queue.has(number)) await openPullRequest(merges, number);
  return queued(merges, number, false);
}

async function queued(
  { queue, take }: Merges,
  number: number,
  merge: boolean,
): Promise<Started> {
  if (!queue.has(number)) await take(number);
  return { merging: true, after: queue.add(number, merge).after };
}

// Whether the card's branch, as pushed, holds the newest main and is the
// code all tests passed on. False when that cannot be told, so the job
// looks.
export async function branchReady(
  project: string,
  base: string,
  number: number,
  tested: string | undefined,
): Promise<boolean> {
  try {
    const ref = `origin/${branchOf(number)}`;
    return (
      (await holdsNewestMain(project, base, ref)) &&
      (await codeOf(project, ref)) === tested
    );
  } catch {
    return false;
  }
}

// The buttons that change a card in Review, refused while it is merged.
const CHANGING = [
  "/api/kobble/factory/change",
  "/api/kobble/factory/delete",
  "/api/kobble/factory/try-it/send-back",
];

export function notWhileMerging(
  routes: Record<string, Route>,
  queue: () => Pick<MergeQueue, "has">,
): Record<string, Route> {
  return Object.fromEntries(
    Object.entries(routes).map(([key, route]): [string, Route] => {
      if (!CHANGING.some((path) => key.endsWith(` ${path}`)))
        return [key, route];
      return [
        key,
        async (body, url) => {
          const number = numberOf(body);
          if (queue().has(number))
            throw new Refused(
              `#${String(number)} is being merged: stop that first.`,
            );
          return await route(body, url);
        },
      ];
    }),
  );
}
