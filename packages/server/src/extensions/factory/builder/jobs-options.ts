// What the jobs on a card are given (jobs.ts).

import type {
  Available,
  Claude,
  FlowLine,
  KobbleSignal,
} from "@software-factory/core";

import type { Browser, BrowserWish } from "../../../kobble/browser.ts";
import type { Phones } from "../phone/phones.ts";
import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import type { IdeasPlug } from "../../../plugs/ideas.ts";
import type { NewSignal } from "../../../plugs/signals.ts";
import type { ToKobble } from "../../../feedback/sender.ts";
import { runsFileIn } from "./build-runs.ts";
import { costsFileIn, costsFor } from "./check-costs.ts";
import type { Shell } from "./checks.ts";
import { claimsIn } from "./job-claims.ts";
import type { BuildCopy } from "./turn.ts";

// One card, one owner (card-copies.ts): takes the card, or says which
// computer has it; whether another took it over since; and saves its work
// when its build stops.
export type Owning = {
  take: (number: number, building: boolean) => Promise<string | null>;
  takenBy: (number: number) => Promise<string | null>;
  save: (number: number) => Promise<void>;
};

export type JobsOptions = {
  cards: Cards;
  // Where the code lives: branches and pull requests go there.
  codeHost: CodeHost;
  claude: Claude;
  available: Available;
  // Each card's own working copy ("card-7").
  copies: { build: (number: number) => Promise<BuildCopy> };
  // None: every card is this factory's, and nothing is saved.
  owning?: Owning;
  shell?: Shell;
  project?: string;
  // Where a job claims its card and its working copy (claims.ts), so no
  // other Kobble works there at the same time; none: not claimed.
  claims?: string;
  // How often a job that waits for a claim looks again (tests: often).
  claimPollMs?: number;
  // Looks at the disk before a card's copy is made or its packages are
  // installed, tidying first when there is too little room: the free bytes
  // when there is still too little, else null. None: not looked at.
  room?: () => Promise<number | null>;
  // Whether there is too little room this moment, before any tidying.
  full?: () => boolean;
  timeLimitMs?: number;
  // The builder's model, read for each job; none: the factory's own.
  model?: () => string | undefined;
  // Whether the team chose Auto-merge, read for each card; none: it
  // waits for review.
  mergeOnGreen?: () => boolean;
  // Signals' report, when it is installed (the factory's own problems).
  signals?: () => { report: (signals: NewSignal[]) => KobbleSignal[] } | null;
  // Sends a problem with Kobble itself to its board (feedback/sender.ts);
  // none: nothing is sent.
  toKobble?: ToKobble;
  // Where a question about a card's goal is explored (Explorations).
  ideas?: () => Pick<IdeasPlug, "question"> | null;
  // The build line the card walks, read for each job: the installed
  // extensions' line, or a team's line its labels choose (lines.ts); none:
  // Factory's own.
  flow?: (labels: string[]) => FlowLine | null;
  // A browser of its own for each turn, headless and without a saved
  // profile (Playwright's), to look at what it built, saving its
  // screenshots in the card's copy; without one it gets none, never the
  // person's own browser.
  browser?: (wish?: BrowserWish) => Promise<Browser>;
  // This computer's phone simulators, for trying phone apps; none: they are
  // tried in the browser only.
  phones?: Phones;
  // The file each job's run is kept in, step by step (build-runs.ts).
  runs?: string;
  // The file what each check costs is kept in (check-costs.ts).
  costs?: string;
  now?: () => Date;
  // This factory's name (claim.ts), written in its starts.
  builder?: string;
  // This computer's name, shown on the cards it builds (the status the
  // builder keeps on a card, status-keeper.ts); none: "This computer".
  computer?: () => string;
  // How a wait is made (the tries again when GitHub fails for a moment); none: a real one. Tests give theirs.
  wait?: (ms: number) => Promise<void>;
};

// What the jobs keep beside their working copies: their runs, claims
// and what the checks cost.
export const keptBeside = (copies: string) => ({
  runs: runsFileIn(copies),
  costs: costsFileIn(copies),
  claims: claimsIn(copies),
});

// Where the builder reports what stopped it, as they were given.
export function reportersOf({
  signals,
  toKobble,
  ideas,
}: Pick<JobsOptions, "signals" | "toKobble" | "ideas">) {
  return {
    ...(signals ? { signals } : {}),
    ...(toKobble ? { toKobble } : {}),
    ...(ideas ? { ideas } : {}),
  };
}

// What the build line is given as the jobs were given it, when set; what the
// checks cost only for the job that builds the card.
export function passedOn(options: JobsOptions, builds?: number) {
  const { shell, mergeOnGreen, builder, wait, full } = options;
  return {
    ...(builds === undefined ? {} : costsFor(options, builds)),
    ...(shell ? { shell } : {}),
    ...(mergeOnGreen ? { mergeOnGreen } : {}),
    ...(builder ? { me: builder } : {}),
    ...(wait ? { wait } : {}),
    ...(full ? { full } : {}),
  };
}
