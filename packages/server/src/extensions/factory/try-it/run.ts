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
import { newPartLight, phoneOf } from "@software-factory/launcher";
import { join, resolve } from "node:path";

import { lanAddress } from "../../../app/reach.ts";
import { type Qr, qrOf } from "../../../qr.ts";
import { Refused } from "../../../refused.ts";
import {
  copyParts,
  openScreens,
  type Started,
} from "../builder/copy-servers.ts";
import { isScreen } from "../builder/copy-ports.ts";
import { ScreensDidNotStart } from "../builder/screens-failed.ts";
import { shellWithin } from "../builder/shell.ts";
import { makeTryCopy, removeTryCopy } from "./copy.ts";
import { needsOwnBuild } from "./expo-go.ts";
import { phoneSettings } from "./phone-settings.ts";
import { tryWithOf } from "../builder/page-file.ts";
import { TRIAL_ENV } from "../../../feedback/trial-board.ts";
import { closedEnv, setRealAi } from "../../../outside/closed-copy.ts";

const HOUR_MS = 60 * 60_000;
const REAL_AI = /\breal AI\b/i;
const SITUATION_MS = 3 * 60_000;

// What it is doing while it starts: the page words each.
export type TryStepKey = "copy" | "packages" | "start" | "situation";

// How a phone app is tried on the owner's phone: the address Expo Go opens,
// also as a QR code, or why it cannot.
export type TryPhone =
  | { url: string; qr: Qr }
  | { cannot: "devices-off" | "no-network" | "expo-go" };

export type TryView = {
  // Whether the project has a product with a page the copy can run.
  canRun: boolean;
  state: "idle" | "starting" | "running" | "failed";
  step: TryStepKey | null;
  // Where the card's version is open, once it runs.
  url: string | null;
  // For a phone app, once it runs; none for any other product.
  phone: TryPhone | null;
  // The version that runs (its commit), so the page shows it is the card's.
  commit: string | null;
  // Why it could not start, in plain words.
  problem: string | null;
  // The situation could not be made: the copy runs, the page opens at its
  // start and says so.
  note: string | null;
  // When it stops by itself if nobody uses it, an ISO time.
  until: string | null;
};

type Entry = {
  view: TryView;
  stop: (() => Promise<void>) | null;
  cancelled: boolean;
  // The start under way, so stopping waits for it.
  working: Promise<void> | null;
  timer: NodeJS.Timeout | null;
};

const idle = (canRun: boolean): TryView => ({
  canRun,
  state: "idle",
  step: null,
  url: null,
  phone: null,
  commit: null,
  problem: null,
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
  network?: () => { host: string | null; address: string | null };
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

  // Whether the project has a product with a page the copy can run.
  canRun(): boolean {
    const loaded = loadFactory(this.options.factory, this.options.available);
    return !("problem" in loaded) && loaded.parts.some(isScreen);
  }

  view(number: number): TryView {
    return { ...(this.runs.get(number)?.view ?? idle(this.canRun())) };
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
      cancelled: false,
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
    entry.cancelled = true;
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
      entry.view.problem = wordsOf(error);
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
    entry.view.phone = tryPhone(root, parts, open.started, network, made.open);
    entry.view.note = made.problem;
    entry.view.state = "running";
    entry.view.step = null;
  }
}

// What the launcher gives a phone app too (part-light.ts): devices are let
// in when this program was told the address (app/reach.ts).
const thisNetwork = () => ({
  host: process.env.FACTORY_LAN_HOST ?? null,
  address: lanAddress(),
});

// The phone app that runs in the copy, as the owner's phone opens it; at the
// page Try it names when that page is the app's.
export function tryPhone(
  root: string,
  parts: Part[],
  started: Started[],
  network: { host: string | null; address: string | null },
  open: string,
): TryPhone | null {
  const app = parts.find(
    (part) =>
      part.phone === "expo-go" && started.some((one) => one.id === part.id),
  );
  if (!app) return null;
  if (needsOwnBuild(resolve(root, app.folder ?? ".")))
    return { cannot: "expo-go" };
  if (!network.host)
    return { cannot: network.address ? "devices-off" : "no-network" };
  const running = started.find((one) => one.id === app.id);
  const port = Number(new URL(running?.address ?? "").port);
  const address = phoneOf(
    app,
    { ...newPartLight(app), light: "running" },
    port,
    network.host,
  );
  if (!address) return null;
  // Expo Go opens a page of the app at "/--/<path>".
  const first = started.find((one) => one.screen)?.id === app.id;
  const url = first && open && open !== "/" ? `${address}/--${open}` : address;
  return { url, qr: qrOf(url) };
}

// The check says so when how the AI behaves is what is tried.
function switchAiOn(copy: string, number: number): void {
  if (REAL_AI.test(tryWithOf(copy, number)?.setUp ?? "")) setRealAi(copy, true);
}

const isCancelled = (entry: Entry): boolean => entry.cancelled;

function wordsOf(error: unknown): string {
  if (error instanceof Refused || error instanceof ScreensDidNotStart)
    return error.message;
  const said = error instanceof Error ? error.message : String(error);
  return `It could not start: ${said}`;
}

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
