// What the build line (build-line.ts) is given in a merge job (merge-run.ts):
// the card's agent turns, what it says, and the merge queue's own hooks.

import type { BuildRun } from "./build-runs.ts";
import type { BoardCard } from "./decide.ts";
import { Held } from "./holds.ts";
import { passedOn } from "./jobs-options.ts";
import type { Kept } from "./kept.ts";
import type { LineTools } from "./line-tools.ts";
import type { MergeJob } from "./merge-queue.ts";
import type { MergeParts, MergeWatch } from "./merge-run.ts";
import { markComment } from "./protocol.ts";

// What the agent is asked to add when it settled or fixed something here.
const SAY_SHORT =
  "This is a merge the owner asked for: keep a done finish to one or two short sentences on what you changed, nothing about tests, pictures or guides. A question says what each side has, so the owner can answer it without opening the branch.";

export function mergeTools(
  parts: MergeParts,
  job: MergeJob,
  card: BoardCard,
  on: MergeWatch,
  run: {
    at: LineTools["at"];
    kept: Kept;
    doubts: string[];
    changed: string[];
    record: BuildRun | null;
  },
): LineTools {
  const { options, status } = parts;
  const { number } = card;
  const agent = parts.agent(card, run.at, on.onActivity);
  return {
    card,
    at: run.at,
    cards: options.cards,
    codeHost: options.codeHost,
    available: options.available,
    onActivity: on.onActivity,
    agent: async (prompt, conversation, clashes, needs, ending) => {
      const answer = await agent(
        `${prompt}\n\n${SAY_SHORT}`,
        conversation,
        clashes,
        needs,
        ending,
      );
      if (answer.status === "done") run.changed.push(answer.text);
      return answer;
    },
    say: (text, note) => options.cards.comment(number, markComment(text, note)),
    onSession: (n, of) => {
      status.session(number, n, of);
    },
    stillOurs: () => parts.owned.still(number),
    byHand: () => Promise.resolve(false),
    onFiles: (files) => {
      on.phase("settling", files);
    },
    now: parts.now,
    inMergeTurn: parts.inMergeTurn,
    beforeMerge: () => {
      if (on.stopped()) throw new Held("Merge");
      on.phase("merging");
    },
    changed: () => short(run.changed),
    notProven: run.doubts,
    kept: run.kept,
    onKeep: (kept) => run.record?.keep(kept),
    ...passedOn(options),
    catchUp: true,
    ...(job.merge ? {} : { mergeOnGreen: () => false }),
  };
}

// What the agent changed, in two lines at most.
export function short(answers: string[]): string {
  const lines = answers
    .flatMap((one) => one.split("\n"))
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
  return lines.slice(0, 2).join(" ");
}
