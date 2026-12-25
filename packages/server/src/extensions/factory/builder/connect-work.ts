// The connected board's work (work-for.ts), kept while a factory is open:
// the builder is on from the start, as the owner left it. Which issues
// Kobble waits for "did it work?" about comes from the records, once the
// server serves them. The code host's live events (when it has them) make
// the board be read at once.

import type { IncomingHttpHeaders } from "node:http";
import { join } from "node:path";

import { readCompany } from "@software-factory/core";

import {
  type CodeHost,
  LIVE_PATH,
  type LiveEvents,
} from "../../../code-host.ts";
import { readBoard } from "../../../connect/board-file.ts";
import { Refused } from "../../../refused.ts";
import { type BoardWork, EVERY_MS } from "./board-work.ts";
import type { CardControls } from "./card-controls.ts";
import type { Merges } from "../merge-routes.ts";
import { TakenOver } from "./owned.ts";
import { workFor, type Working, type WorkSettings } from "./work-for.ts";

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

// The tracker the company file names, or none when it cannot be read.
function trackerIn(root: string): string | null {
  const read = readCompany(join(root, "factory.json"));
  return "problem" in read ? null : read.company.tracker;
}

// The Factory's board work: connected once a factory with a board opens,
// connected again when the board changes, stopped when the factory closes.
export class ConnectedWork {
  private readonly settings: Omit<WorkSettings, "root">;
  private working: Working | null = null;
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
    const view = this.working?.work.view() ?? null;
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
    if (!this.working || !this.base || this.signals) return;
    const { work, codeHost } = this.working;
    if (!codeHost.live) return;
    this.signals = codeHost.live({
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
    void this.working?.work.refresh();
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
    this.working = "problem" in made ? null : made;
    this.problem = "problem" in made ? made.problem : null;
    this.working?.work.start();
    this.startSignals();
  }

  // The factory closes: the cards building here are saved, while their
  // sessions still run.
  async saveAll(): Promise<void> {
    await this.working?.jobs.saveAll();
  }

  stop(): void {
    this.soon.cancel();
    this.signals?.stop();
    this.signals = null;
    this.working?.work.stop();
    this.working = null;
    this.problem = null;
    this.board = "";
  }

  // The merge queue, and how the owner's Merge takes a card for this
  // computer.
  merging(): Pick<Merges, "queue" | "take"> {
    const { work, jobs } = this.all();
    return {
      queue: work.merges,
      take: async (number) => {
        try {
          await jobs.owned.take(number, false);
        } catch (error) {
          if (!(error instanceof TakenOver)) throw error;
          throw new Refused(error.message);
        }
      },
    };
  }

  // The builder on the connected board; none without one.
  builder(): BoardWork | null {
    return this.working?.work ?? null;
  }

  // For the Board tab's buttons.
  orRefuse(): BoardWork {
    return this.all().work;
  }

  private all(): Working {
    if (!this.working)
      throw new Refused(
        this.problem ?? "Connect a board first: the builder works its cards.",
      );
    return this.working;
  }

  // Pause, Take it back … on one card.
  controlsOrRefuse(): CardControls {
    return this.all().controls;
  }

  // The code host, when the board is connected and one is.
  hostOrNull(): CodeHost | null {
    return this.working?.codeHost ?? null;
  }

  // Where the code lives, for the card panel and Resolve.
  hostOrRefuse(): CodeHost {
    return this.all().codeHost;
  }
}
