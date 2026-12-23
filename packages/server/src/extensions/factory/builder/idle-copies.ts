// The factory's copies that have had no card for a day give their room back.
// A build copy holds its installed packages and its build, often a gigabyte
// or more (a clone of the project's packages takes almost nothing, but the
// packages of a lock file of its own and the products' builds do), and
// nothing took them away once a card was done. Here they go once a copy is
// idle; its code, branch, commits, uncommitted work, settings files and
// databases stay, and the next card in it installs its packages again by
// itself (install.ts). The sweep (sweep.ts) leaves the factory's own copies
// alone; this is what they get instead.
//
// What goes: every `node_modules` and the products' build folders (`dist`,
// `build`, ...), and only where git ignores them: a folder git keeps (or a
// link by that name) stays. A copy is idle when no card in progress, stuck
// or waiting for an answer uses it, the factory is not working in it, no
// program runs in it, and it was last used over a day ago.

import { existsSync, lstatSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { run } from "@software-factory/core";

import { type Card, isStuck } from "../../../cards/cards.ts";
import { runningIn } from "../../../running-in.ts";
import { lastUsed } from "../../../prototypes/upkeep.ts";
import { claimed, claimsIn } from "./claims.ts";
import { packagesOf } from "./package-donors.ts";
import { type Listed, listed, realOf, within } from "./sweep.ts";

const DAY_MS = 24 * 3_600_000;

// The folders of a product's build, by their usual names.
const BUILD_OUTPUT = ["dist", "build", "dist-prototype", ".next", "out"];

export type IdleSettings = {
  // The project's own folder (its main worktree).
  source: string;
  // The folder the factory's copies are in.
  copies: string;
  // The numbers of the cards that use a copy: in progress, stuck, or
  // waiting for an answer.
  cardsInUse: () => Promise<ReadonlySet<number>>;
  // The copies the factory is working in right now.
  working: () => string[];
  // The folders programs run in; read from the computer when not given.
  inUse?: () => Promise<string[]>;
  // After how long unused a copy is idle; a day when not given.
  after?: number;
  now?: () => number;
  say?: (line: string) => void;
};

export type Emptied = { emptied: string[] };

export async function emptyIdleCopies(
  settings: IdleSettings,
): Promise<Emptied> {
  const done: Emptied = { emptied: [] };
  const idle = await idleCopies(settings);
  if (idle.length === 0) return done;
  const used = await settings.cardsInUse();
  const busy = (await (settings.inUse ?? runningIn)()).map(realOf);
  for (const copy of idle) {
    const path = realOf(copy.path);
    const card = /^factory\/issue-(\d+)$/.exec(copy.branch ?? "")?.[1];
    const taken =
      (card !== undefined && used.has(Number(card))) ||
      workedIn(settings, path) ||
      busy.some((inner) => within(inner, path));
    if (taken || !(await emptied(path))) continue;
    done.emptied.push(path);
    (settings.say ?? ((line) => process.stdout.write(`${line}\n`)))(
      `Emptied ${path}: no card used it lately, so its installed packages and build went.`,
    );
  }
  return done;
}

// Whether this factory, or another Kobble, works in the copy now.
const workedIn = (settings: IdleSettings, path: string): boolean =>
  settings.working().some((one) => within(realOf(one), path)) ||
  claimed(join(claimsIn(settings.copies), basename(path)));

// The factory's copies (the folders of its own folder that are copies of the
// project) that nobody used for the time set.
async function idleCopies(settings: IdleSettings): Promise<Listed[]> {
  const [, ...all] = await listed(settings.source);
  if (!existsSync(settings.copies)) return [];
  const home = realOf(settings.copies);
  const now = (settings.now ?? Date.now)();
  return all.filter(
    (copy) =>
      !copy.locked &&
      existsSync(copy.path) &&
      dirname(realOf(copy.path)) === home &&
      now - lastUsed(copy.path) > (settings.after ?? DAY_MS),
  );
}

// Takes the ignored packages and build folders out of the copy; whether any
// went.
async function emptied(copy: string): Promise<boolean> {
  let any = false;
  for (const folder of await candidatesIn(copy))
    if (await ignored(copy, folder)) {
      rmSync(folder, { recursive: true, force: true });
      any = true;
    }
  return any;
}

// The packages folders of the copy, and the build folders beside each
// product's `product.json` (and the copy's top), as real folders.
async function candidatesIn(copy: string): Promise<string[]> {
  const products = await run("git", [
    "-C",
    copy,
    "ls-files",
    "--",
    "product.json",
    "**/product.json",
  ]).catch(() => "");
  const outputs = [
    copy,
    ...products
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((file) => join(copy, dirname(file))),
  ].flatMap((folder) => BUILD_OUTPUT.map((name) => join(folder, name)));
  return [...packagesOf(copy, true), ...outputs].filter(isFolder);
}

// A real folder (not a link, which is no one's packages or build).
function isFolder(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

// Whether git ignores the folder: it does not once it keeps something in it.
async function ignored(copy: string, folder: string): Promise<boolean> {
  try {
    await run("git", ["-C", copy, "check-ignore", "-q", "--", folder]);
    return true;
  } catch {
    return false;
  }
}

// The cards that use a copy: open ones in progress, stuck, or waiting for an
// answer ("did it work?").
export function cardsUsing(
  cards: Card[],
  waiting: ReadonlySet<number>,
): Set<number> {
  return new Set(
    cards
      .filter(
        (card) =>
          !card.closed &&
          (card.stage === "doing" ||
            isStuck(card.labels) ||
            waiting.has(card.number)),
      )
      .map((card) => card.number),
  );
}

// The builder's emptying of idle copies, as the board is now; it runs beside
// the sweep (sweep.ts).
export function emptyingIdle(options: {
  project: string;
  copies: string;
  cards: { list: () => Promise<Card[]> };
  waiting?: () => ReadonlySet<number>;
  // The names of the copies the factory works in now.
  working: () => string[];
  now?: () => number;
  // After how long unused a copy is idle (a day when not given).
  after?: number;
}): () => Promise<void> {
  return async () => {
    await emptyIdleCopies({
      source: options.project,
      copies: options.copies,
      cardsInUse: async () =>
        cardsUsing(
          await options.cards.list(),
          options.waiting?.() ?? new Set(),
        ),
      working: () =>
        options.working().map((name) => join(options.copies, name)),
      ...(options.now ? { now: options.now } : {}),
      ...(options.after === undefined ? {} : { after: options.after }),
    });
  };
}
