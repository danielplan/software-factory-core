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
import { onOpenStep } from "./step-closing.ts";
import { markComment } from "./protocol.ts";

// What the agent is told besides in a merge job.
const ASKED_MERGE =
  "This is a merge the owner asked for. The card's page is written already: change it only where what you did here makes it untrue. A question says what each side has, so the owner can answer it without opening the branch.";

export function mergeTools(
  parts: MergeParts,
  job: MergeJob,
  card: BoardCard,
  on: MergeWatch,
  run: {
    at: LineTools["at"];
    kept: Kept;
    changed: string[];
    record: BuildRun | null;
  },
): LineTools {
  const { options, status } = parts;
  const { number } = card;
  const agent = onOpenStep(
    run.record,
    number,
    parts.agent(card, run.at, on.onActivity),
  );
  return {
    card,
    at: run.at,
    cards: options.cards,
    codeHost: options.codeHost,
    available: options.available,
    onActivity: on.onActivity,
    ...(run.record ? { during: run.record.during } : {}),
    agent: told(agent, run.changed),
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
    kept: run.kept,
    onKeep: (kept) => run.record?.keep(kept),
    ...passedOn(options, number),
    heavyToCard: true,
    catchUp: true,
    goesFirst: true,
    ...(job.merge ? {} : { mergeOnGreen: () => false }),
  };
}

// The agent in a merge job: told so, and what it changed is kept.
const told =
  (agent: LineTools["agent"], changed: string[]): LineTools["agent"] =>
  async (prompt, conversation, clashes, needs, ending) => {
    const answer = await agent(
      `${prompt}\n\n${ASKED_MERGE}`,
      conversation,
      clashes,
      needs,
      ending,
    );
    if (answer.status === "done") changed.push(answer.text);
    return answer;
  };

// What the agent changed, in two lines at most.
export function short(answers: string[]): string {
  const lines = answers
    .flatMap((one) => one.split("\n"))
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
  return lines.slice(0, 2).join(" ");
}
