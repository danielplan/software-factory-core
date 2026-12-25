// The merge queue of a connected board: what a job is given (the card as the
// board reads it, the jobs' own steps), and the board told as it goes.

import { dirname, join } from "node:path";

import type { ActivityView } from "../../../api.ts";
import type { Card, Cards } from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
import type { Jobs } from "./jobs.ts";
import { MergeQueue } from "./merge-queue.ts";
import type { Pause } from "./usage-limit.ts";

// How many of a job's last lines the card's panel shows.
const STEPS = 40;

export type MergeWiring = {
  jobs: Jobs;
  cards: Cards;
  // The listed cards as the rules need them (snapshot.ts).
  snapshot: (listed: Card[]) => Promise<BoardCard[]>;
  onChange: () => void;
  onActivity: ((activity: ActivityView) => void) | undefined;
  onPause: (pause: Pause) => void;
  // The board is read again.
  refresh: () => void;
  now: () => Date;
};

export function mergeQueueFor(wiring: MergeWiring): MergeQueue {
  const { jobs, cards } = wiring;
  const { runs } = jobs.options;
  const queue = new MergeQueue({
    file: runs ? join(dirname(runs), "merge-jobs.json") : undefined,
    interrupt: (number) => {
      jobs.holds.ask(number);
    },
    onChange: wiring.onChange,
    now: wiring.now,
    run: async (job, on) => {
      const listed = await cards.list();
      const found = listed.find((card) => card.number === job.number);
      const [card] = found ? await wiring.snapshot([found]) : [];
      if (!card) return {};
      const steps: string[] = [];
      try {
        return await jobs.merge(job, card, {
          ...on,
          onPause: wiring.onPause,
          onActivity: (line) => {
            steps.push(line);
            wiring.onActivity?.({
              number: job.number,
              activity: line,
              steps: steps.slice(-STEPS),
            });
          },
        });
      } finally {
        wiring.refresh();
      }
    },
  });
  // A build that ends while main moved, or while another merge is in line,
  // merges in that line.
  jobs.handOff = (number, holdsNewestMain) => {
    if (holdsNewestMain && !queue.busy()) return false;
    queue.add(number, true);
    return true;
  };
  return queue;
}
