// What the jobs on a card are given (jobs.ts).

import type {
  Available,
  Claude,
  FlowLine,
  KobbleSignal,
} from "@software-factory/core";

import type { Browser, BrowserWish } from "../../../kobble/browser.ts";
import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import type { NewSignal } from "../../../plugs/signals.ts";
import type { ToKobble } from "../../../feedback/sender.ts";
import { runsFileIn } from "./build-runs.ts";
import type { Shell } from "./checks.ts";
import { claimsIn } from "./claims.ts";
import type { BuildCopy } from "./turn.ts";

export type ReadCopy = { path: string; prepareReadOnly: () => Promise<void> };

export type JobsOptions = {
  cards: Cards;
  // Where the code lives: branches and pull requests go there.
  codeHost: CodeHost;
  claude: Claude;
  available: Available;
  // The working copies of each lane; place 1 is "chat" and "build", the
  // others "chat-2", "build-2" … (cards at once, each in a copy of its own).
  copies: {
    chat: (place: number) => Promise<ReadCopy>;
    build: (place: number) => Promise<BuildCopy>;
  };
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
  timeLimitMs?: number;
  // The builder's model, read for each job; none: the factory's own.
  model?: () => string | undefined;
  // Whether the team chose merge on green, read for each pull request;
  // none: it waits for review.
  mergeOnGreen?: () => boolean;
  // Signals' report, when it is installed (merge on green's failures).
  signals?: () => { report: (signals: NewSignal[]) => KobbleSignal[] } | null;
  // Sends a problem with Kobble itself to its board (feedback/sender.ts);
  // none: nothing is sent.
  toKobble?: ToKobble;
  // The build line the card walks, read for each job: the installed
  // extensions' line, or a team's line its labels choose (lines.ts); none:
  // Factory's own.
  flow?: (labels: string[]) => FlowLine | null;
  // A browser of its own for each turn, headless and without a saved
  // profile (Playwright's), to look at what it built, saving its
  // screenshots in the card's copy; without one it gets none, never the
  // person's own browser.
  browser?: (wish?: BrowserWish) => Promise<Browser>;
  // The file each job's run is kept in, step by step (build-runs.ts).
  runs?: string;
  now?: () => Date;
  // This factory's name (claim.ts), written in its starts.
  builder?: string;
  // This computer's name, shown on the cards it builds (the status the
  // builder keeps on a card, status-keeper.ts); none: "This computer".
  computer?: () => string;
  // How a wait is made (the start's settling, the tries again when GitHub
  // fails for a moment); none: a real one. Tests give theirs.
  wait?: (ms: number) => Promise<void>;
};

// What the jobs keep beside their working copies: their runs and claims.
export const keptBeside = (copies: string) => ({
  runs: runsFileIn(copies),
  claims: claimsIn(copies),
});

// Where the builder reports what stopped it, as they were given.
export function reportersOf({
  signals,
  toKobble,
}: Pick<JobsOptions, "signals" | "toKobble">) {
  return {
    ...(signals ? { signals } : {}),
    ...(toKobble ? { toKobble } : {}),
  };
}
