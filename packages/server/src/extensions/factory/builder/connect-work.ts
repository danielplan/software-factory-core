// The connected board's work, put together: its cards, the builder and the
// coach in the cards (the builder on from the start, the coach off until
// the owner switches it on), with their
// working copies in a folder next to the project. None without a connected
// board. Which issues Kobble waits for "did it work?" about comes from the
// records, once the server serves them. The code host's live events (when
// it has them) make the board be read at once.

import type { IncomingHttpHeaders } from "node:http";
import { basename, dirname, join } from "node:path";

import {
  type Available,
  builderModel,
  type Claude,
  computerName,
  type KobbleSignal,
  mergesOnGreen,
  parallelCards,
  readCompany,
  run,
  Workspace,
} from "@software-factory/core";

import type { ActivityView } from "../../../api.ts";
import type { Browser } from "../../../kobble/browser.ts";
import type { NewSignal } from "../../../plugs/signals.ts";
import { cardFlow, installedFlow } from "../../../lines.ts";
import { Refused } from "../../../refused.ts";
import type { Cards } from "../../../cards/cards.ts";
import { cardsFor, type TaskBoards } from "../../../cards/cards-for.ts";
import { readBoard } from "../../../connect/board-file.ts";
import { homeOf } from "../../../prototypes/copies.ts";
import { BoardWork, EVERY_MS } from "./board-work.ts";
import { CardControls } from "./card-controls.ts";
import { runsFileIn } from "./build-runs.ts";
import { builderSwitchIn } from "./builder-switch.ts";
import { builderIdIn } from "./claim.ts";
import { copyName, Jobs } from "./jobs.ts";
import { type JobsOptions, reportersOf } from "./jobs-options.ts";
import { sweepingAfterMerges } from "./sweep.ts";
import { roomFor, tidyingFor } from "./tidy-copies.ts";
import {
  type CodeHost,
  codeHostFor,
  type CodeHosts,
  LIVE_PATH,
  type LiveEvents,
} from "../../../code-host.ts";

// Reading the board while the code host's events come as they happen: a
// fallback only, as each relevant event reads it at once. A card moved on
// a personal account's board (whose moves GitHub does not send) shows with
// the next reading; moves made in Kobble read it at once.
export const WITH_SIGNALS_MS = 15 * 60_000;
// Events that come close together (a comment, a label and a review in one
// go) make one reading, this long after the first.
export const SETTLE_MS = 3_000;

// Something done once, `ms` after the first of the asks that come close
// together.
export type Settler = { ask: () => void; cancel: () => void };

export function settler(run: () => void, ms: number): Settler {
  let waiting: NodeJS.Timeout | null = null;
  return {
    ask: () => {
      if (waiting) return;
      waiting = setTimeout(() => {
        waiting = null;
        run();
      }, ms);
      waiting.unref();
    },
    cancel: () => {
      if (waiting) clearTimeout(waiting);
      waiting = null;
    },
  };
}

export type WorkSettings = {
  // The factory's folder and the project around it.
  root: string;
  project: string;
  claude: Claude;
  available: Available;
  onChange: () => void;
  // A job's line changed (a card's latest step and last steps).
  onActivity?: (activity: ActivityView) => void;
  waiting?: () => ReadonlySet<number>;
  browser?: () => Promise<Browser>;
  // The code hosts, by the extension that fills the `code` slot with one,
  // and the trackers' cards, by the one that fills the `tasks` slot.
  codeHosts: CodeHosts;
  boards: TaskBoards;
  // Signals' report, when it is installed.
  signals?: () => { report: (signals: NewSignal[]) => KobbleSignal[] } | null;
} & Pick<JobsOptions, "toKobble">;

// A builder's copy of the project, named for its job.
export function copyMaker(
  project: string,
  copies: string,
  pullRequests: { baseBranch: () => Promise<string> },
) {
  return async (name: string) =>
    new Workspace(
      {
        source: project,
        workspaces: copies,
        // The prototype copies are the factory's too: a card's branch is
        // freed from them; anywhere else it is a person's.
        ownCopies: [homeOf(project)],
        baseBranch: await pullRequests.baseBranch(),
      },
      name,
    );
}

export function workFor(settings: WorkSettings):
  | {
      work: BoardWork;
      repository: string;
      codeHost: CodeHost;
      controls: CardControls;
    }
  | { problem: string }
  | null {
  const { root, project, claude, available, onChange, waiting, browser } =
    settings;
  const found = cardsFor(root, settings.boards);
  if ("problem" in found) return null;
  const copies = copiesFolder(project);
  const codeHost = codeHostFor(
    root,
    available.extensions,
    settings.codeHosts,
    found.repository,
  );
  if ("problem" in codeHost) return codeHost;
  const copyOf = copyMaker(project, copies, codeHost);
  // The factory's name: two factories on one board never build one card.
  const builder = builderIdIn(copies);
  const room = roomFor(settings, copies, found.cards, codeHost, {
    working: () => jobs.working(),
  });
  const jobs: Jobs = new Jobs({
    builder,
    room: () => room(),
    cards: found.cards,
    codeHost,
    claude,
    available,
    copies: {
      chat: (place) => copyOf(copyName("chat", place)),
      build: (place) => copyOf(copyName("build", place)),
    },
    ...readEachJob(root, available),
    runs: runsFileIn(copies),
    ...reportersOf(settings),
    ...(browser ? { browser } : {}),
  });
  const work = new BoardWork({
    builder,
    cards: found.cards,
    // Worktrees beside the project whose pull request was merged go.
    pullRequests: sweepingAfterMerges(
      codeHost,
      tidyingFor(settings, copies, found.cards, codeHost, jobs),
    ),
    jobs,
    local: (number) => jobs.status.localOf(number),
    onChange,
    ...(settings.onActivity ? { onActivity: settings.onActivity } : {}),
    places: () => parallelCards(root),
    // On as the factory starts, unless switched off on this computer.
    ...builderSwitchIn(copies),
    ...(waiting ? { waiting } : {}),
  });
  const controls = controlsFor(found.cards, jobs, work, codeHost, project);
  return { work, repository: found.repository, codeHost, controls };
}

// The owner's controls on the cards, with this factory's name, account and
// how to see whether another factory pushed a card's branch.
function controlsFor(
  cards: Cards,
  jobs: Jobs,
  work: BoardWork,
  codeHost: CodeHost,
  project: string,
): CardControls {
  return new CardControls(cards, jobs.holds, work, {
    me: builderIdIn(copiesFolder(project)),
    account: () => codeHost.signedIn?.() ?? Promise.resolve(null),
    pushed: (branch) => branchPushed(project, branch),
  });
}

// Whether the card's branch is on the code host: another factory pushed work
// on it (git never asks for a password here).
async function branchPushed(project: string, branch: string): Promise<boolean> {
  const listed = await run(
    "git",
    ["-C", project, "ls-remote", "--heads", "origin", branch],
    {
      env: { GIT_TERMINAL_PROMPT: "0" },
    },
  );
  return listed.trim() !== "";
}

// What the builder reads again for each job, as the factory's files are
// now: its model, whether the team chose merge on green, and the card's
// line.
function readEachJob(root: string, available: Available) {
  return {
    project: dirname(root),
    model: () => builderModel(root),
    computer: () => computerName(root),
    mergeOnGreen: () => mergesOnGreen(root),
    // The installed extensions' line, as the factory's files are now, or
    // the team's line the card's labels choose.
    flow: (labels: string[]) => {
      const flow = installedFlow(root, available);
      return flow && cardFlow(root, flow, labels);
    },
  };
}

// The tracker the company file names, or none when it cannot be read.
function trackerIn(root: string): string | null {
  const read = readCompany(join(root, "factory.json"));
  return "problem" in read ? null : read.company.tracker;
}

// Where the builder's working copies are, next to the project.
export const copiesFolder = (project: string) =>
  join(dirname(project), `${basename(project)}-factory-copies`);

// The Factory's board work: connected once a factory with a board opens,
// connected again when the board changes, stopped when the factory closes.
export class ConnectedWork {
  private readonly settings: Omit<WorkSettings, "root">;
  private work: BoardWork | null = null;
  // The owner's controls on one card (card-controls.ts).
  private controls: CardControls | null = null;
  private codeHost: CodeHost | null = null;
  // Why the builder cannot work the connected board (no code host to push
  // to); none when it can, or when no board is connected.
  private problem: string | null = null;
  private signals: LiveEvents | null = null;
  // A reading waiting for the events that come with the first to settle.
  private readonly soon: Settler;
  // The factory's own address, once it listens: where the code host sends
  // its events.
  private base: string | null = null;
  // The tracker and board it was connected to, to see when they change.
  private board = "";
  // The issues Kobble waits for "did it work?" about, once the records are
  // served (the board may connect before).
  private waiting: () => ReadonlySet<number> = () => new Set();

  constructor(
    settings: Omit<WorkSettings, "root" | "waiting">,
    settleMs = SETTLE_MS,
  ) {
    this.settings = { ...settings, waiting: () => this.waiting() };
    this.soon = settler(() => {
      this.refresh();
    }, settleMs);
  }

  view() {
    const view = this.work?.view() ?? null;
    return view && this.signals
      ? { ...view, signals: this.signals.view() }
      : view;
  }

  // The factory listens at this address: the code host's events can come.
  listenAt(base: string): void {
    this.base = base;
    this.startSignals();
  }

  // An event the code host sent: checked by the host, and the board read
  // soon (SETTLE_MS, once for the events that come with it) when it is
  // about this board. False when it is not the host's.
  signal(headers: IncomingHttpHeaders, body: string): boolean {
    const relevant = this.signals?.take(headers, body) ?? null;
    if (relevant === null) return false;
    if (relevant) this.soon.ask();
    return true;
  }

  private startSignals(): void {
    if (!this.work || !this.base || this.signals || !this.codeHost?.live)
      return;
    const work = this.work;
    this.signals = this.codeHost.live({
      url: `${this.base}${LIVE_PATH.replace(/^\/api/, "")}`,
      onLive: () => {
        work.every(WITH_SIGNALS_MS);
        void work.refresh();
        this.settings.onChange();
      },
      onLost: () => {
        work.every(EVERY_MS);
        void work.refresh();
        this.settings.onChange();
      },
    });
    void this.signals.start();
  }

  // Reads the board again now (a ticket was made or answered).
  refresh(): void {
    void this.work?.refresh();
  }

  // Where the board learns which issues wait for "did it work?": the
  // records.
  waitFor(waiting: () => ReadonlySet<number>): void {
    this.waiting = waiting;
  }

  // Connects to the factory's board, again when the board changed (the
  // owner connected another one, or changed board.json by hand) or the
  // tracker did: connecting writes board.json before the company file
  // names the tracker, and the board must follow both at once.
  connect(root: string): void {
    const board = JSON.stringify([trackerIn(root), readBoard(root)]);
    if (board === this.board) return;
    this.stop();
    this.board = board;
    const made = workFor({ ...this.settings, root }) ?? { problem: null };
    const working = "problem" in made ? null : made;
    this.problem = "problem" in made ? made.problem : null;
    this.work = working?.work ?? null;
    this.controls = working?.controls ?? null;
    this.codeHost = working?.codeHost ?? null;
    this.work?.start();
    this.startSignals();
  }

  stop(): void {
    this.soon.cancel();
    this.signals?.stop();
    this.signals = null;
    this.work?.stop();
    this.work = null;
    this.controls = null;
    this.codeHost = null;
    this.problem = null;
    this.board = "";
  }

  // The builder on the connected board; none without one.
  builder(): BoardWork | null {
    return this.work;
  }

  // For the Board tab's buttons.
  orRefuse(): BoardWork {
    if (!this.work)
      throw new Refused(
        this.problem ?? "Connect a board first: the builder works its cards.",
      );
    return this.work;
  }

  // Pause, Take it back … on one card.
  controlsOrRefuse(): CardControls {
    this.orRefuse();
    if (!this.controls) throw new Refused("The builder cannot work here.");
    return this.controls;
  }

  // Where the code lives, for the card panel and Resolve.
  // The code host, when the board is connected and one is.
  hostOrNull(): CodeHost | null {
    return this.work ? this.codeHost : null;
  }

  hostOrRefuse(): CodeHost {
    this.orRefuse();
    if (!this.codeHost) throw new Refused("There is no code host yet.");
    return this.codeHost;
  }
}
