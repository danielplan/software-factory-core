// What the build line (build-line.ts) is given to do a card with.

import type { Available } from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import type { Told } from "../../../page-view.ts";
import type { CodeHost } from "../../../code-host.ts";
import type { PullRequestLeft } from "./build-runs.ts";
import type { During } from "./step-parts.ts";
import type { Kept } from "./kept.ts";
import type { StepNeeds } from "./step-needs.ts";
import type { CheckCosts } from "./check-costs.ts";
import type { Shell } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import type { StepKind, Word } from "./step-tools.ts";
import type { Note } from "./protocol.ts";
import type { BuildCopy } from "./turn.ts";

// How a turn ended (answer.ts): the status the line goes on with, its words
// (the card's page, or the question), and Try it's word.
export type Answer = {
  status: string;
  text: string;
  word?: Word;
  // With "needs you": what the person should decide or look at.
  sentence?: string;
  // What else it tells them.
  told?: Told;
  // What of the card Build left unbuilt, when it did.
  left?: string;
  // The built version's check failed, so Try it was not asked (try-turn.ts).
  builtFailed?: true;
};

// One conversation for the whole job: the first turn starts it, every
// later one goes on in it.
export type Conversation = { id: string; resume: boolean };

export type LineTools = {
  card: BoardCard;
  at: { name: string; build: () => Promise<BuildCopy> };
  cards: Cards;
  codeHost: CodeHost;
  available: Available;
  shell?: Shell;
  // What the checks cost here (check-costs.ts); none: not kept.
  costs?: CheckCosts;
  // A check this card made heavier gets a card of its own, not a turn of
  // Bolt's here: other cards wait behind this one (the merge line).
  heavyToCard?: boolean;
  onActivity: (line: string) => void;
  // Keeps what a step is at in the card's run (step-parts.ts); none: nothing
  // is kept.
  during?: During;
  // An agent's turn on the card's branch, in the job's conversation; one
  // that `needs` a browser is not run without it, and answers blocked.
  agent: (
    prompt: string,
    conversation: Conversation,
    clashes?: string[],
    needs?: StepNeeds,
    // Which words it may end with; none: Build's.
    step?: StepKind,
  ) => Promise<Answer>;
  say: (text: string, note: Note) => Promise<void>;
  // A long step goes on in its next session (the second, the third).
  onSession?: (n: number, of: number) => void;
  // Whether a person works on the card by hand (said on the card).
  byHand: () => Promise<boolean>;
  // The free bytes when the disk has too little room for a copy and its
  // packages, after tidying (the job then waits); null: there is room.
  room?: () => Promise<number | null>;
  // Whether there is too little room this moment, before any tidying: a
  // check that failed then is run again (disk-pause.ts).
  full?: () => boolean;
  // Whether the team chose Auto-merge, read when "Can it be merged?"
  // asks; none: it waits for review.
  mergeOnGreen?: () => boolean;
  // Runs one merge at a time in this factory (merge-step.ts).
  inMergeTurn: <T>(work: () => Promise<T>) => Promise<T>;
  // Right before the merge itself; a Stop throws (merge-run.ts).
  beforeMerge?: () => void;
  // Hands a card whose build found main moved, or a merge under way, to the
  // merge queue (merge-queue.ts): true when it did.
  handOff?: (holdsNewestMain: boolean) => boolean;
  // What the agent changed in a merge job, in a line or two.
  changed?: () => string;
  // The files that clash, as they are settled.
  onFiles?: (files: number) => void;
  now?: () => Date;
  // The steps the card's last job passed before the factory closed on it
  // (build-runs.ts): a check in a conversation of its own that passed then
  // is not run again when nothing was built since.
  passedBefore?: string[];
  me?: string; // this factory's name (claim.ts)
  // Stops the job when another factory took the card over (owned.ts): before
  // its branch is pushed.
  stillOurs?: () => Promise<void>;
  wait?: (ms: number) => Promise<void>;
  // What the card's run kept (kept.ts), and hears what it keeps next.
  kept?: Kept;
  onKeep?: (kept: Kept) => void;
  // The card only takes in the newest main (catchUpFlow): the job builds
  // nothing, and tries only a product changed since it was tried.
  catchUp?: boolean;
  // A job of the merge line: all its tests go first on this computer.
  goesFirst?: boolean;
  // The job only hands the card over (only-pull-request.ts): the same.
  handingOnly?: boolean;
  // Hears that GitHub did not answer while the pull request was opened:
  // the checks passed on this commit, and only the pull request is left.
  onlyPullRequestLeft?: (left: PullRequestLeft) => void;
};
