// The copy's products with a screen, started by the factory for a step that
// tries them (the feature check) and stopped when the step ends. The
// factory's agents run without background tasks (core warm.ts), so a
// server the agent starts itself ends with its command: the feature check
// never saw its change on screen (#394). They run from the copy, on ports
// of the copy's own place (copy-env.ts), so they never meet the owner's
// app or another card's. What an earlier step left running in the copy is
// stopped first, and a server that answers without having been started here
// stops the step: it may run another card's code (#802). A start that does
// not work is tried once more (#620).

import { randomUUID } from "node:crypto";
import { join } from "node:path";

import {
  addressOf,
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  type Part,
  type Product,
} from "@software-factory/core";
import { Launcher, type PartView } from "@software-factory/launcher";

import { closedParts } from "../../../outside/closed-copy.ts";
import { type Apps, writtenBy } from "./app-lines.ts";
import { placeOf } from "./copy-env.ts";
import { withCopyEnv, withEnv, withStandIns } from "./copy-part-env.ts";
import { withTrialValues } from "./copy-trying.ts";
import { isScreen, isStartable, movable, onOwnPorts } from "./copy-ports.ts";
import { stopLeftoversIn } from "./leftovers.ts";
import { didNotStart, stillRunning } from "./screens-failed.ts";

// A product the factory started for the step, and where it answers. `screen`:
// people open it in a browser; the others came up because a screen needs
// them (a server behind a page), and the step is told about them too: their
// stand-ins and real AI are the feature's, though nobody opens them (#686).
// `outside`: it runs without having been started here, so it is never restarted.
export type Started = {
  id: string;
  address: string;
  screen: boolean;
  outside?: true;
};

// The copy's parts, its products on the copy's own ports; none when its
// factory cannot be read. With `written`, on the ports the project's files
// name instead. With `standIns`, the settings that switch each
// product's stand-ins on are added (the products started for Implement and
// the feature check); with `built`, those products' settings for trying their
// built version too (try-built.ts).
export function copyParts(
  copy: string,
  available: Available,
  options: {
    standIns?: boolean;
    written?: boolean;
    built?: Pick<Product, "id" | "tryBuilt">[];
  } = {},
): Part[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  if (options.written) return loaded.parts;
  const place = placeOf(copy);
  const moved = place ? onOwnPorts(loaded.parts, place.port) : loaded.parts;
  const parts = withEnv(
    withCopyEnv(moved, loaded.products, copy),
    copy,
    (id) => options.built?.find((one) => one.id === id)?.tryBuilt?.env,
  );
  return options.standIns
    ? withTrialValues(
        closedParts(withStandIns(parts, loaded.products, copy), copy),
        loaded.products,
        copy,
      )
    : parts;
}

// The work, with the copy's screens running (what they need started
// first), stopped after it whatever happens.
export async function withCopyProducts<T>(
  copy: string,
  available: Available,
  onActivity: (line: string) => void,
  work: (started: Started[]) => Promise<T>,
): Promise<T> {
  const parts = copyParts(copy, available, { standIns: true });
  await stopLeftoversIn(copy, onActivity);
  return await withScreens(join(copy, FACTORY_FOLDER), parts, onActivity, work);
}

export async function withRestartableCopyProducts<T>(
  copy: string,
  available: Available,
  onActivity: (line: string) => void,
  work: (open: OpenScreens) => Promise<T>,
  built: Product[] = [],
): Promise<T> {
  const root = join(copy, FACTORY_FOLDER);
  // A restart uses the same fixture, while a later check starts fresh.
  const fixture = randomUUID();
  const parts = copyParts(copy, available, { standIns: true, built }).map(
    (part) =>
      movable(part)
        ? { ...part, env: { ...part.env, FACTORY_CHECK_FIXTURE: fixture } }
        : part,
  );
  await stopLeftoversIn(copy, onActivity);
  const open = await openOwnedScreens(root, parts, onActivity);
  // What came up without an address runs too: it is not said to be off.
  open.addRunning();
  try {
    return await work(open);
  } finally {
    await open.stop();
  }
}

// The parts' screens started from the factory folder `root`, for the work.
export async function withScreens<T>(
  root: string,
  parts: Part[],
  onActivity: (line: string) => void,
  work: (started: Started[]) => Promise<T>,
): Promise<T> {
  const open = await openScreens(root, parts, onActivity);
  try {
    return await work(open.started);
  } finally {
    await open.stop();
  }
}

type OpenScreens = {
  // What runs; a product started on request joins it.
  started: Started[];
  stop: () => Promise<void>;
  restart: (id: string) => Promise<void>;
  // The products the step may ask the factory to start, and how (card 968).
  startable: string[];
  start: (id: string) => Promise<void>;
  addRunning: () => void;
  // What the products started here wrote last (app-lines.ts).
  written: Apps;
};

// The parts' screens started and left running, with what runs and how to
// stop it: the one start of the copy's products, for the feature check
// (withScreens) and for a card's "Try it", which keeps them running until
// the owner decides. When they do not start, nothing is left running.
export async function openScreens(
  root: string,
  parts: Part[],
  onActivity: (line: string) => void,
): Promise<Pick<OpenScreens, "started" | "stop">> {
  return await openOwnedScreens(root, parts, onActivity);
}

async function openOwnedScreens(
  root: string,
  parts: Part[],
  onActivity: (line: string) => void,
): Promise<OpenScreens> {
  const screens = parts.filter(isScreen);
  const startable = parts.filter(isStartable);
  if (startable.length === 0 && screens.length === 0) return nothingToRun();
  const launcher = new Launcher({ root, parts });
  const stop = async () => {
    await launcher.stopAll();
    launcher.close();
  };
  const owned = { root, parts, startable, onActivity };
  const open = ownedBy(launcher, owned, stop);
  if (screens.length === 0) return open;
  try {
    onActivity("Starting the copy's products to try them");
    const { state, links } = await startOwn(
      launcher,
      root,
      parts,
      screens,
      onActivity,
    );
    open.started.push(...runningOf(root, parts, state, links));
    return open;
  } catch (error) {
    await stop();
    throw error;
  }
}

// What the step may do with the copy's products once the launcher has them.
function ownedBy(
  launcher: Launcher,
  {
    root,
    parts,
    startable,
    onActivity,
  }: {
    root: string;
    parts: Part[];
    startable: Part[];
    onActivity: (line: string) => void;
  },
  stop: () => Promise<void>,
): OpenScreens {
  const started: Started[] = [];
  const addRunning = () => {
    started.push(...newlyUp(root, parts, launcher.state(), started));
  };
  return {
    started,
    stop,
    written: () => writtenBy(launcher, root, parts),
    restart: async (id) => {
      onActivity("Restarting " + id + " in the check copy");
      await launcher.restartOwnedPart(id);
    },
    startable: startable.map((part) => part.id),
    start: async (id) => {
      const wanted = startable.filter((part) => part.id === id);
      onActivity("Starting " + id + " in the check copy");
      try {
        await startOwn(launcher, root, parts, wanted, onActivity);
      } finally {
        addRunning();
      }
    },
    addRunning,
  };
}

const nothingToRun = (): OpenScreens => ({
  started: [],
  stop: () => Promise.resolve(),
  restart: () =>
    Promise.reject(new Error("No products are running in this check.")),
  startable: [],
  start: () => Promise.reject(new Error("This check has nothing to start.")),
  addRunning: () => undefined,
  written: () => [],
});

// These started, each tried twice, and none of them answered by something
// this launcher did not start.
async function startOwn(
  launcher: Launcher,
  root: string,
  parts: Part[],
  wanted: Part[],
  onActivity: (line: string) => void,
) {
  const up = await startTwice(launcher, wanted, onActivity);
  if (up.failing.length > 0) throw didNotStart(up.state, up.failing);
  const old = notStartedHere(parts, up.state);
  if (old.length > 0) throw stillRunning(old, parts, root);
  return up;
}

// The products that run and are not yet listed, such as one started on
// request with what it needs. One without an address has "".
function newlyUp(
  root: string,
  parts: Part[],
  state: PartView[],
  listed: Started[],
): Started[] {
  const outside = outsideOf(state);
  const up = new Set(
    state.filter((part) => part.light === "running").map((part) => part.id),
  );
  return parts
    .filter(movable)
    .filter(
      (part) => up.has(part.id) && !listed.some((one) => one.id === part.id),
    )
    .map((part) => ({
      id: part.id,
      address: addressOf(part, parts, root) ?? "",
      screen: false,
      ...(outside.has(part.id) ? { outside: true as const } : {}),
    }));
}

// The products started, and once more those that did not come up: a slow
// first start (a build, a database waking) often works the second time.
async function startTwice(
  launcher: Launcher,
  wanted: Part[],
  onActivity: (line: string) => void,
) {
  const attempt = async (which: Part[]) => {
    for (const part of which) await launcher.start(part.id);
    const state = launcher.state();
    const links = new Map(
      state.flatMap((part) =>
        part.light === "running" && part.link ? [[part.id, part.link]] : [],
      ),
    );
    // A page is up when it has its link; anything else when it runs.
    const failing = which.filter((part) =>
      part.open
        ? !links.has(part.id)
        : state.find((one) => one.id === part.id)?.light !== "running",
    );
    return { state, links, failing };
  };
  const first = await attempt(wanted);
  if (first.failing.length === 0) return first;
  onActivity("The copy's products did not start, trying once more");
  return await attempt(first.failing);
}

// The ids of the parts that answer without having been started here.
const outsideOf = (state: PartView[]) =>
  new Set(state.filter((part) => part.outside).map((part) => part.id));

// The products found already answering: the launcher takes such a server as
// running, but it was not started here, so its code may be older. One that is
// never started here (`start: "never"`) is meant to run by itself.
function notStartedHere(parts: Part[], state: PartView[]): Part[] {
  const outside = outsideOf(state);
  return parts.filter(
    (part) => movable(part) && part.start !== "never" && outside.has(part.id),
  );
}

// What runs now: the screens at their link, and what came up for them (their
// backends) at their address, the screens first.
export function runningOf(
  root: string,
  parts: Part[],
  state: PartView[],
  links: Map<string, string>,
): Started[] {
  const up = new Set(
    state.filter((part) => part.light === "running").map((part) => part.id),
  );
  const behind = parts.filter(
    (part) => movable(part) && !isScreen(part) && up.has(part.id),
  );
  const outside = outsideOf(state);
  const marked = (one: Started): Started =>
    outside.has(one.id) ? { ...one, outside: true } : one;
  return [
    ...parts.filter(isScreen).map((screen) =>
      marked({
        id: screen.id,
        address: links.get(screen.id) ?? "",
        screen: true,
      }),
    ),
    ...behind.flatMap((part): Started[] => {
      const address = addressOf(part, parts, root);
      return address ? [marked({ id: part.id, address, screen: false })] : [];
    }),
  ];
}
