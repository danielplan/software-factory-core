// The copy's products with a screen, started by the factory for a step that
// tries them (the feature check) and stopped when the step ends. The
// factory's agents run without background tasks (core warm.ts), so a
// server the agent starts itself ends with its command: the feature check
// never saw its change on screen (#394). They run from the copy, on ports
// of the copy's own place (copy-env.ts), so they never meet the owner's
// app or another card's.

import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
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

import { placeOf, PORTS_EACH } from "./copy-env.ts";

// A product the factory started for the step, and where it answers. `screen`:
// people open it in a browser; the others came up because a screen needs
// them (a server behind a page), and the step is told about them too: their
// stand-ins and real AI are the feature's, though nobody opens them (#686).
export type Started = { id: string; address: string; screen: boolean };

// The copy's products did not start: what the launcher said, and the last
// lines each one wrote while starting. The step is not run (an agent shown
// a copy that does not answer only guessed that "the servers are down",
// with no reason), the card says why.
export class ScreensDidNotStart extends Error {}

const OUTPUT_LINES = 15;
// Of those, the first lines are kept too: a crash puts what went wrong (the
// missing module's name) at the top and the stack under it.
const HEAD_LINES = 5;

// The copy's parts, its products on the copy's own ports; none when its
// factory cannot be read. With `standIns`, the settings that switch each
// product's stand-ins on are added (the feature check's products only).
export function copyParts(
  copy: string,
  available: Available,
  options: { standIns?: boolean } = {},
): Part[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  const place = placeOf(copy);
  const moved = place ? onOwnPorts(loaded.parts, place.port) : loaded.parts;
  const parts = withCopyEnv(moved, loaded.products, copy);
  return options.standIns ? withStandIns(parts, loaded.products, copy) : parts;
}

// What each product's stand-ins are, for the step that tries them: the
// products that declare some, with what they stand in for and the made-up
// sign-in they offer, if any.
export function standInsOf(
  copy: string,
  available: Available,
): {
  id: string;
  name: string;
  about: string;
  signIn?: { user: string; password: string };
}[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  return loaded.products.flatMap((product) =>
    product.standIns
      ? [
          {
            id: product.id,
            name: product.name,
            about: product.standIns.about,
            signIn: product.standIns.signIn,
          },
        ]
      : [],
  );
}

// The products that say their copy reaches the real AI, with what it is and
// how to bring it into a situation that shows a feature (`realAi`).
export function realAiOf(
  copy: string,
  available: Available,
): { id: string; name: string; about: string; how: string }[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  return loaded.products.flatMap((product) =>
    product.realAi
      ? [
          {
            id: product.id,
            name: product.name,
            about: product.realAi.about,
            how: product.realAi.how,
          },
        ]
      : [],
  );
}

// The products that say how the situation of a card's Try it is made
// (`tryIt`), with the words the check's `Set up` line may use.
export function tryItOf(
  copy: string,
  available: Available,
): { id: string; name: string; about: string }[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  return loaded.products.flatMap((product) =>
    product.tryIt
      ? [{ id: product.id, name: product.name, about: product.tryIt.about }]
      : [],
  );
}

// The products' stand-in settings added to their parts' own ("{copy}" is
// the copy's folder).
export function withStandIns(
  parts: Part[],
  products: Pick<Product, "id" | "standIns">[],
  copy: string,
): Part[] {
  return withEnv(
    parts,
    copy,
    (id) => products.find((one) => one.id === id)?.standIns?.env,
  );
}

// The products' copy settings (`copyEnv`) added to their parts' own, as
// a working copy runs them: "{port:<id>}" (the launcher fills it in with
// that product's port in the copy) points one product at another's, so
// a copy's page talks to its own server, not to one on the usual port.
export function withCopyEnv(
  parts: Part[],
  products: Pick<Product, "id" | "copyEnv">[],
  copy: string,
): Part[] {
  return withEnv(
    parts,
    copy,
    (id) => products.find((one) => one.id === id)?.copyEnv,
  );
}

function withEnv(
  parts: Part[],
  copy: string,
  envOf: (id: string) => Record<string, string> | undefined,
): Part[] {
  return parts.map((part) => {
    const env = envOf(part.id);
    if (!env || Object.keys(env).length === 0) return part;
    // A product makes its own folders inside "{data}", not the folder
    // itself (Coval's database could not start, 14 Dec): made here.
    if (Object.values(env).some((value) => value.includes("{data}")))
      mkdirSync(dataOf(copy), { recursive: true });
    const filled = Object.fromEntries(
      Object.entries(env).map(([key, value]) => [
        key,
        value.replaceAll("{copy}", copy).replaceAll("{data}", dataOf(copy)),
      ]),
    );
    return { ...part, env: { ...part.env, ...filled } };
  });
}

// The copy's own data ("{data}": a product's database files), beside the
// copy rather than in it, so its data is never committed with the work.
const dataOf = (copy: string) => `${copy}-data`;

// Each product with a fixed port moves to one of the copy's, counted down
// from the last of its hundred (the first ones are its tests': E2E_PORT),
// and the port written in its products' commands and settings with it.
export function onOwnPorts(parts: Part[], first: number): Part[] {
  const moved = new Map<number, number>();
  for (const part of parts)
    if (movable(part) && part.port && "fixed" in part.port)
      moved.set(part.port.fixed, first + PORTS_EACH - 1 - moved.size);
  const swap = (text: string) =>
    text.replace(/\d+/g, (n) => String(moved.get(Number(n)) ?? n));
  return parts.map((part) => {
    if (!movable(part)) return part;
    const to =
      part.port && "fixed" in part.port ? moved.get(part.port.fixed) : null;
    return {
      ...part,
      ...(to ? { port: { fixed: to } } : {}),
      ...(part.run ? { run: part.run.map(swap) } : {}),
      ...(part.env
        ? {
            env: Object.fromEntries(
              Object.entries(part.env).map(([k, v]) => [k, swap(v)]),
            ),
          }
        : {}),
    };
  });
}

const movable = (part: Part) => part.area === "products" && Boolean(part.run);

// A product people open in a browser: one the factory starts, with a page.
export const isScreen = (part: Part) => movable(part) && Boolean(part.open);

// The work, with the copy's screens running (what they need started
// first), stopped after it whatever happens.
export async function withCopyProducts<T>(
  copy: string,
  available: Available,
  onActivity: (line: string) => void,
  work: (started: Started[]) => Promise<T>,
): Promise<T> {
  const parts = copyParts(copy, available, { standIns: true });
  return await withScreens(join(copy, FACTORY_FOLDER), parts, onActivity, work);
}

export async function withRestartableCopyProducts<T>(
  copy: string,
  available: Available,
  onActivity: (line: string) => void,
  work: (open: OpenScreens) => Promise<T>,
): Promise<T> {
  const root = join(copy, FACTORY_FOLDER);
  // A restart uses the same fixture, while a later check starts fresh.
  const fixture = randomUUID();
  const parts = copyParts(copy, available, { standIns: true }).map((part) =>
    movable(part)
      ? { ...part, env: { ...part.env, FACTORY_CHECK_FIXTURE: fixture } }
      : part,
  );
  const open = await openOwnedScreens(root, parts, onActivity);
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
  started: Started[];
  stop: () => Promise<void>;
  restart: (id: string) => Promise<void>;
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
  if (screens.length === 0)
    return {
      started: [],
      stop: () => Promise.resolve(),
      restart: () =>
        Promise.reject(new Error("No products are running in this check.")),
    };
  const launcher = new Launcher({ root, parts });
  const stop = async () => {
    await launcher.stopAll();
    launcher.close();
  };
  try {
    onActivity("Starting the copy's products to try them");
    for (const screen of screens) await launcher.start(screen.id);
    const state = launcher.state();
    const links = new Map(
      state.flatMap((part) =>
        part.light === "running" && part.link ? [[part.id, part.link]] : [],
      ),
    );
    const failing = screens.filter((screen) => !links.has(screen.id));
    if (failing.length > 0)
      throw new ScreensDidNotStart(whyNot(state, failing));
    return {
      started: runningOf(root, parts, state, links),
      stop,
      restart: async (id) => {
        onActivity("Restarting " + id + " in the check copy");
        await launcher.restartOwnedPart(id);
      },
    };
  } catch (error) {
    await stop();
    throw error;
  }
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
  return [
    ...parts.filter(isScreen).map((screen): Started => ({
      id: screen.id,
      address: links.get(screen.id) ?? "",
      screen: true,
    })),
    ...behind.flatMap((part): Started[] => {
      const address = addressOf(part, parts, root);
      return address ? [{ id: part.id, address, screen: false }] : [];
    }),
  ];
}

// The first lines and the last of what a part wrote, when it wrote more than
// fits.
export function shortened(details: string[]): string[] {
  if (details.length <= OUTPUT_LINES) return details;
  return [
    ...details.slice(0, HEAD_LINES),
    "…",
    ...details.slice(-(OUTPUT_LINES - HEAD_LINES)),
  ];
}

// Why the products did not start, as the card says it: the launcher's own
// words for each part with a problem (a screen, or what it needs first) and
// the tail of what it wrote.
function whyNot(state: PartView[], failing: Part[]): string {
  const lines = state.flatMap(({ id, name, problem }) => {
    if (!problem) return [];
    const tail = shortened(problem.details).join("\n");
    const said = tail ? `\n\n\`\`\`\n${tail}\n\`\`\`` : "";
    return [
      `- **${name}** (\`${id}\`): ${problem.title}. ${problem.text}${said}`,
    ];
  });
  const names = failing.map((part) => `**${part.name}**`).join(", ");
  const why = lines.map((line) => `\n\n${line}`).join("");
  return `The factory could not start the copy's products to check the feature (${names} did not answer), so the check did not run.${why}`;
}
