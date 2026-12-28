// "Try it" on a card in Review: the card's own branch started in a copy of
// its own, with the demo's data, the stand-ins and the real AI, the way the
// feature check starts its copy (copy-servers.ts: no second way to start a
// product), and kept running until the owner decides or an hour passes unused.
// Pressed again, it opens the same one. The owner's own app, projects and
// data are never touched: the copy has its own folder, ports and home folder.

import {
  FACTORY_FOLDER,
  loadFactory,
  type Available,
} from "@software-factory/core";
import type { Part } from "@software-factory/core";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import type { HaltView } from "../../../halt-view.ts";
import { Refused } from "../../../refused.ts";
import {
  copyParts,
  openScreens,
  type Started,
} from "../builder/copy-servers.ts";
import { isScreen } from "../builder/copy-ports.ts";
import { shellWithin } from "../../../checks/shell.ts";
import { makeTryCopy, removeTryCopy, switchAiOn } from "./copy.ts";
import { phoneSettings } from "./phone-settings.ts";
import { tryWithOf } from "../builder/page-file.ts";
import { whyNot } from "./why-not.ts";
import { type Network, thisNetwork, type TryPhone } from "./phone.ts";
import type { OnSimulator, SimulatorView } from "./simulator.ts";
import { addSimulator, openPhone } from "./ways-in.ts";
import type { Platform } from "../phone/computer.ts";
import type { Phones } from "../phone/phones.ts";
import { TRIAL_ENV } from "../../../feedback/trial-board.ts";
import { closedEnv } from "../../../outside/closed-copy.ts";

const HOUR_MS = 60 * 60_000;
const SITUATION_MS = 3 * 60_000;

// What it is doing while it starts: the page words each. "download": one did
// not come through, and it waits to try again.
export type TryStepKey =
  "copy" | "packages" | "download" | "start" | "situation";

export type TryView = {
  // Whether the project has a product with a page the copy can run.
  canRun: boolean;
  state: "idle" | "starting" | "running" | "failed";
  step: TryStepKey | null;
  // Where the card's version is open, once it runs.
  url: string | null;
  // For a phone app, once it runs; none for any other product.
  phone: TryPhone | null;
  // The phone app on this computer's simulator; none when none can open it.
  simulator: SimulatorView | null;
  // The version that runs (its commit), so the page shows it is the card's.
  commit: string | null;
  // Why it could not start, in plain words.
  problem: string | null;
  halt: HaltView | null;
  // The situation could not be made: the copy runs, the page opens at its
  // start and says so.
  note: string | null;
  // When it stops by itself if nobody uses it, an ISO time.
  until: string | null;
};

type Entry = {
  view: TryView;
  stop: (() => Promise<void>) | null;
  // Aborted when it is stopped, which also ends a wait for a download.
  stopping: AbortController;
  // The start under way, so stopping waits for it.
  working: Promise<void> | null;
  timer: NodeJS.Timeout | null;
  simulator?: OnSimulator;
};

const idle = (canRun: boolean): TryView => ({
  canRun,
  state: "idle",
  step: null,
  url: null,
  phone: null,
  simulator: null,
  commit: null,
  problem: null,
  halt: null,
  note: null,
  until: null,
});

export type TryItOptions = {
  // The project's folder and its factory's.
  project: string;
  factory: string;
  available: Available;
  // The page is told when a card's copy changed (starts, runs, stops).
  onChange?: (number: number) => void;
  // How long an unused copy runs; an hour when not given.
  after?: number;
  now?: () => number;
  // The disk's free space (the tests give their own).
  free?: () => number;
  // This computer's address on the network, and whether devices are let in
  // (the tests give their own).
  network?: () => Network;
  // This computer's simulators; none: a phone app opens none.
  phones?: Phones;
  // What it does, which the tests replace: the copy, the start, the situation.
  using?: Partial<{
    copy: typeof makeTryCopy;
    open: typeof openScreens;
    situation: typeof makeSituation;
  }>;
};

export class TryIts {
  private readonly runs = new Map<number, Entry>();

  private readonly options: TryItOptions;

  constructor(options: TryItOptions) {
    this.options = options;
  }

  // The cards whose version starts or runs: ending Kobble ends those.
  cardsAtWork(): number[] {
    return [...this.runs]
      .filter(([, entry]) => entry.view.state !== "failed")
      .map(([number]) => number);
  }

  // Whether the project has a product with a page the copy can run.
  canRun(): boolean {
    const loaded = loadFactory(this.options.factory, this.options.available);
    return !("problem" in loaded) && loaded.parts.some(isScreen);
  }

  view(number: number): TryView {
    const entry = this.runs.get(number);
    return {
      ...(entry?.view ?? idle(this.canRun())),
      simulator: entry?.simulator?.view() ?? null,
    };
  }

  // The running card's phone app, on a simulator.
  simulator(number: number, platform: Platform): TryView {
    const found = this.runs.get(number)?.simulator;
    if (!found) throw new Refused("Start Try it first.");
    this.touch(number);
    found.start(platform);
    return this.view(number);
  }

  // The card's version running: the one there is, else started now (the
  // view says what it is doing; the page asks again until it runs).
  start(number: number): TryView {
    if (!this.canRun())
      throw new Refused("This project has no product with a page to try.");
    const have = this.runs.get(number);
    if (have && have.view.state !== "failed") {
      this.touch(number);
      return this.view(number);
    }
    const entry: Entry = {
      view: { ...idle(true), state: "starting", step: "copy" },
      stop: null,
      stopping: new AbortController(),
      working: null,
      timer: null,
    };
    this.runs.set(number, entry);
    this.arm(number, entry);
    entry.working = this.go(number, entry).finally(() => {
      entry.working = null;
    });
    this.changed(number);
    return this.view(number);
  }

  // Used: the hour starts again.
  touch(number: number): void {
    const entry = this.runs.get(number);
    if (entry && entry.view.state !== "failed") this.arm(number, entry);
  }

  // Stopped, with its copy: when the owner decided, or the hour passed.
  async stop(number: number): Promise<void> {
    const entry = this.runs.get(number);
    if (!entry) return;
    this.runs.delete(number);
    entry.stopping.abort();
    if (entry.timer) clearTimeout(entry.timer);
    await entry.working;
    await entry.stop?.();
    await removeTryCopy(this.options.project, number);
    this.changed(number);
  }

  async stopAll(): Promise<void> {
    for (const number of [...this.runs.keys()]) await this.stop(number);
  }

  private arm(number: number, entry: Entry): void {
    if (entry.timer) clearTimeout(entry.timer);
    const after = this.options.after ?? HOUR_MS;
    entry.view.until = new Date(
      (this.options.now ?? Date.now)() + after,
    ).toISOString();
    entry.timer = setTimeout(() => void this.stop(number), after);
    entry.timer.unref();
  }

  private changed(number: number): void {
    this.options.onChange?.(number);
  }

  private step(number: number, entry: Entry, step: TryStepKey): void {
    if (isCancelled(entry)) return;
    entry.view.step = step;
    this.changed(number);
  }

  private async go(number: number, entry: Entry): Promise<void> {
    try {
      await this.bringUp(number, entry);
    } catch (error) {
      if (isCancelled(entry)) return;
      await entry.stop?.();
      entry.stop = null;
      entry.view.state = "failed";
      entry.view.step = null;
      Object.assign(entry.view, whyNot(error));
      await removeTryCopy(this.options.project, number).catch(() => "");
    }
    this.changed(number);
  }

  // The copy, its products and the situation, one after the other; each step
  // is said while it is done. Stopped meanwhile, it ends where it is (stop
  // takes away what was made).
  private async bringUp(number: number, entry: Entry): Promise<void> {
    const { project, available, using } = this.options;
    const copy = await (using?.copy ?? makeTryCopy)(project, number, {
      available,
      step: (step) => {
        this.step(number, entry, step);
      },
      onActivity: () => {},
      wait: (ms) => sleep(ms, undefined, { signal: entry.stopping.signal }),
      ...(this.options.free ? { free: this.options.free } : {}),
    });
    if (isCancelled(entry)) return;
    entry.view.commit = copy.commit;
    this.step(number, entry, "start");
    switchAiOn(copy.folder, number);
    const network = (this.options.network ?? thisNetwork)();
    const parts = phoneSettings(
      copy.folder,
      tryParts(copy.folder, available, number, copy.commit),
      copyParts(copy.folder, available, { written: true }),
      network.host,
    );
    const root = join(copy.folder, FACTORY_FOLDER);
    const open = await (using?.open ?? openScreens)(root, parts, () => {});
    entry.stop = open.stop;
    if (isCancelled(entry)) return;
    this.step(number, entry, "situation");
    const made = await (using?.situation ?? makeSituation)({
      copy: copy.folder,
      available,
      number,
      commit: copy.commit,
      started: open.started,
    });
    const screen = open.started.find((one) => one.screen);
    entry.view.url = screen ? pageAt(screen.address, made.open) : null;
    const copyRun = { root, parts, open, network, path: made.open };
    await openPhone(entry, copyRun);
    addSimulator(entry, copyRun, this.options.phones, () => {
      this.changed(number);
    });
    entry.view.note = made.problem;
    entry.view.state = "running";
    entry.view.step = null;
  }
}

const isCancelled = (entry: Entry): boolean => entry.stopping.signal.aborted;

// The copy's products as the feature check starts them (its own ports, the
// stand-ins on), and told whose version runs: FACTORY_TRY_CARD and
// FACTORY_TRY_COMMIT, for a product that shows it. Its home folder is its
// own: the owner's list of projects is never read or written, and no
// feedback reaches the real board.
export function tryParts(
  copy: string,
  available: Available,
  number: number,
  commit: string,
): Part[] {
  const tell = {
    FACTORY_TRY_CARD: String(number),
    FACTORY_TRY_COMMIT: commit.slice(0, 7),
    SOFTWARE_FACTORY_HOME: `${copy}-home`,
    ...TRIAL_ENV,
  };
  return copyParts(copy, available, { standIns: true }).map((part) =>
    part.area === "products" && part.run
      ? { ...part, env: { ...tell, ...part.env } }
      : part,
  );
}

// An address and a path in it: the page's own origin, the path the situation
// or the check named; the page's link itself when none did.
export function pageAt(address: string, path: string): string {
  if (!path) return address;
  return `${new URL(address).origin}${path}`;
}

const OPEN_LINE = /^FACTORY_OPEN=(\/(?!\/)\S*)\s*$/;

// The situation Try it named, made by the product's own command in
// the copy that runs; what page to open (the command's FACTORY_OPEN, else
// Try it's page, else none: the page's start) and what went wrong, in
// words, when the command failed (the copy still runs).
export async function makeSituation(tools: {
  copy: string;
  available: Available;
  number: number;
  commit: string;
  started: Started[];
}): Promise<{ open: string; problem: string | null }> {
  const asked = tryWithOf(tools.copy, tools.number) ?? {
    open: "",
    setUp: "",
  };
  const loaded = loadFactory(join(tools.copy, FACTORY_FOLDER), tools.available);
  const product =
    "problem" in loaded ? undefined : loaded.products.find((one) => one.tryIt);
  if (!product?.tryIt || !asked.setUp)
    return { open: asked.open, problem: null };
  const addresses = Object.fromEntries(
    tools.started.map((one) => [
      `FACTORY_URL_${one.id.toUpperCase().replaceAll("-", "_")}`,
      one.address,
    ]),
  );
  const made = await shellWithin(SITUATION_MS)(
    product.folder,
    product.tryIt.situation,
    {
      ...closedEnv(tools.copy, process.env),
      ...addresses,
      FACTORY_TRY_CARD: String(tools.number),
      FACTORY_TRY_COMMIT: tools.commit,
      FACTORY_TRY_SETUP: asked.setUp,
    },
  );
  if (!made.ok)
    return {
      open: asked.open,
      problem: `The situation could not be made (${lastLine(made.output)}), so the page opens at its start.`,
    };
  const printed = made.output
    .split("\n")
    .flatMap((line) => OPEN_LINE.exec(line.trim())?.[1] ?? [])
    .at(-1);
  return { open: printed ?? asked.open, problem: null };
}

const lastLine = (output: string): string =>
  output.trim().split("\n").at(-1)?.slice(0, 200) || "it printed nothing";
