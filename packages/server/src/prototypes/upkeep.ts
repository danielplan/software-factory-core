// The prototypes' copies taken away once nobody needs them: each is a whole
// copy of the code with its installed packages, a gigabyte or more, and
// without upkeep they pile up beside the project (`<project>-prototypes/`).
//
// - An exploration handed off or dropped: all its copies go, as Hand off
//   and Drop take them away (copies.ts), in case the factory was closed
//   then or they were left from before.
// - Any other copy (an open exploration's prototype, a card's from
//   `software-factory prototype #7`): it goes once nobody used it for a
//   while (a setting, 14 days unless set; `<copy>.used`, its last commit,
//   else when its folder changed), and at once when the disk is nearly
//   full, unless it was used in the last hour.
//
// A copy goes only when nothing can be lost: it has no changes (no new
// files either), its commits are on the code host, no program runs in it and the factory is not making or
// running it; a locked one is left alone. Its branch stays, here and on
// origin, so opening the prototype again makes the copy again from it
// (with a fresh install). Its other files beside it stay too (the maker's
// session, the product it is in, a demo), but `<copy>.used`: a prototype
// without its copy is not started again by itself after a restart.

import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from "node:fs";
import { join } from "node:path";

import { run } from "@software-factory/core";

import { changesIn, removeCopy, unpushedIn } from "../copy-changes.ts";
import { ENOUGH_ROOM_BYTES, freeOn, gigabytes } from "../disk-room.ts";
import { runningIn } from "../running-in.ts";
import { homeOf, removeIdeaCopies } from "./copies.ts";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
// How often the upkeep looks, at most: an hour, or five minutes while the
// disk is nearly full.
const EVERY_MS = HOUR_MS;
const LOW_EVERY_MS = 5 * 60_000;
// How a copy's `.git` file says where its git files are.
const GITDIR = "gitdir: ";

export type UpkeepOptions = {
  project: string;
  // Whether an idea's folder belongs to an exploration handed off or
  // dropped: all its copies go.
  finished: (idea: string) => boolean;
  // Whether the factory is making or running this copy (its idea and its
  // key; for a card's copy, the idea is `issue-<n>` and the key empty).
  busy: (idea: string, key: string) => boolean;
  // After how many days unused a copy goes; 0 never (but when finished).
  days: () => number;
  // Said for each copy taken away and what was freed in all; a line on the
  // server's log unless given.
  say?: (line: string) => void;
  // What was already said as kept, so it is said once.
  told?: Set<string>;
  now?: () => number;
  // Free space on the disk the copies are on (the tests give their own).
  freeBytes?: () => number;
  inUse?: () => Promise<string[]>;
};

export type Tidied = {
  removed: string[];
  kept: { path: string; why: string }[];
  // Roughly what the copies taken away took, in bytes.
  freed: number;
};

// A copy: its folder, and the idea and key it is told apart by.
type Found = { path: string; idea: string; key: string };

// Looks now: finished explorations' copies, then unused ones.
export async function tidyCopies(options: UpkeepOptions): Promise<Tidied> {
  const home = homeOf(options.project);
  if (!existsSync(home)) return { removed: [], kept: [], freed: 0 };
  const tidied: Tidied = { removed: [], kept: [], freed: 0 };
  const low = (options.freeBytes ?? freeOn(home))() < ENOUGH_ROOM_BYTES;
  const copies = await openCopies(options, home, tidied);
  const after = unusedFor(options, low);
  if (after !== null) {
    const now = (options.now ?? Date.now)();
    const stale = copies.filter((one) => now - lastUsed(one.path) > after);
    if (stale.length > 0) await removeUnused(options, stale, tidied);
  }
  if (tidied.removed.length > 0) await told(options, tidied, low);
  return tidied;
}

// Looks now at a project's prototype copies when the disk is short, outside
// any factory: no exploration is finished, nothing is known to be in use
// (a program in a copy, unsaved work and a lock still keep it), and an hour
// unused is enough.
export async function tidyUnusedCopies(
  project: string,
  now?: () => number,
): Promise<Tidied> {
  return await tidyCopies({
    project,
    finished: () => false,
    busy: () => false,
    days: () => 0,
    ...(now ? { now } : {}),
  });
}

// How long a copy is unused before it goes; none when copies are kept.
function unusedFor(options: UpkeepOptions, low: boolean): number | null {
  if (low) return HOUR_MS;
  const days = options.days();
  return days > 0 ? days * DAY_MS : null;
}

// The copies of what is still open (and cards'); a finished exploration's
// go at once, all together.
async function openCopies(
  options: UpkeepOptions,
  home: string,
  tidied: Tidied,
): Promise<Found[]> {
  const copies: Found[] = [];
  for (const entry of readdirSync(home, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folder = join(home, entry.name);
    if (isCopy(folder)) {
      copies.push({ path: folder, idea: entry.name, key: "" });
      continue;
    }
    const inside = copiesIn(folder, entry.name);
    if (options.finished(entry.name) && !inside.some(busyIn(options)))
      await removeFinished(options, entry.name, inside, tidied);
    else copies.push(...inside);
  }
  return copies;
}

async function removeFinished(
  options: UpkeepOptions,
  idea: string,
  inside: Found[],
  tidied: Tidied,
): Promise<void> {
  const folder = join(homeOf(options.project), idea);
  const size = await sizeOf(folder);
  for (const one of await removeIdeaCopies(options.project, idea)) {
    tidied.kept.push(one);
    const line = `Kept the copy ${one.path}: ${one.why}.`;
    if (options.told?.has(line)) continue;
    options.told?.add(line);
    sayOf(options)(line);
  }
  if (existsSync(folder)) return;
  tidied.removed.push(...inside.map((one) => one.path));
  tidied.freed += size;
}

async function told(
  options: UpkeepOptions,
  tidied: Tidied,
  low: boolean,
): Promise<void> {
  await run("git", ["-C", options.project, "worktree", "prune"]).catch(
    () => "",
  );
  const say = sayOf(options);
  for (const path of tidied.removed) say(`Took away the copy ${path}.`);
  const why = low ? " (the disk was nearly full)" : "";
  say(
    `Prototype copies taken away: ${String(tidied.removed.length)}, about ${gigabytes(tidied.freed)} freed${why}.`,
  );
}

const sayOf = (options: UpkeepOptions) =>
  options.say ?? ((line: string) => process.stdout.write(`${line}\n`));

async function removeUnused(
  options: UpkeepOptions,
  stale: Found[],
  tidied: Tidied,
): Promise<void> {
  const busy = await (options.inUse ?? runningIn)();
  for (const copy of stale) {
    const why = await keptBecause(options, copy, busy);
    if (why) {
      tidied.kept.push({ path: copy.path, why });
      continue;
    }
    const size = await sizeOf(copy.path);
    try {
      // Git itself refuses a copy that has changes (packages apart).
      await removeCopy(options.project, copy.path);
      rmSync(`${copy.path}.used`, { force: true });
      tidied.removed.push(copy.path);
      tidied.freed += size;
    } catch (error) {
      tidied.kept.push({
        path: copy.path,
        why: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

async function keptBecause(
  options: UpkeepOptions,
  copy: Found,
  inUse: string[],
): Promise<string | null> {
  if (busyIn(options)(copy)) return "the factory is making or running it";
  if (
    inUse.some((path) => path === copy.path || path.startsWith(`${copy.path}/`))
  )
    return "a program is running in it";
  if (await locked(options.project, copy.path)) return "it is locked";
  if (await changesIn(copy.path)) return "it has changes not committed";
  return (await unpushedIn(copy.path))
    ? "it has commits that are not on the code host"
    : null;
}

const busyIn =
  (options: UpkeepOptions) =>
  (copy: Found): boolean =>
    options.busy(copy.idea, copy.key);

// A copy of the code: a git worktree's folder (`.git` is a file in one).
function isCopy(folder: string): boolean {
  const git = join(folder, ".git");
  return existsSync(git) && statSync(git).isFile();
}

function copiesIn(folder: string, idea: string): Found[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isCopy(join(folder, entry.name)))
    .map((entry) => ({
      path: join(folder, entry.name),
      idea,
      key: entry.name,
    }));
}

// When it was last used: opened, made or changed on this computer
// (`<copy>.used`), committed to, else when its folder last changed.
export function lastUsed(path: string): number {
  const times = [statSync(path).mtimeMs];
  const mark = `${path}.used`;
  if (existsSync(mark)) {
    const at = Date.parse(readFileSync(mark, "utf8").trim());
    if (!Number.isNaN(at)) times.push(at);
  }
  const head = headTime(path);
  if (head !== null) times.push(head);
  return Math.max(...times);
}

// When the copy last committed or switched, read from its git files (no
// git to start for each copy).
function headTime(path: string): number | null {
  try {
    const link = readFileSync(join(path, ".git"), "utf8").trim();
    const gitDir = link.startsWith(GITDIR) ? link.slice(GITDIR.length) : "";
    if (!gitDir) return null;
    const logs = join(gitDir, "logs", "HEAD");
    return existsSync(logs) ? statSync(logs).mtimeMs : null;
  } catch {
    return null;
  }
}

async function locked(project: string, path: string): Promise<boolean> {
  const out = await run("git", [
    "-C",
    project,
    "worktree",
    "list",
    "--porcelain",
  ]).catch(() => "");
  return out
    .split(/\r?\n\r?\n/)
    .some(
      (entry) =>
        entry.startsWith(`worktree ${path}\n`) && /^locked/m.test(entry),
    );
}

// Roughly what a folder takes; 0 when it cannot be told (Windows).
async function sizeOf(folder: string): Promise<number> {
  if (process.platform === "win32") return 0;
  const out = await run("du", ["-sk", folder]).catch(() => "");
  const kilobytes = Number(out.trim().split(/\s+/)[0]);
  return Number.isFinite(kilobytes) ? kilobytes * 1024 : 0;
}

// When the upkeep looks: asked often (the factory starts, a prototype is
// made or opened), it looks at most once an hour, every five minutes while
// the disk is nearly full; one look at a time, in the background.
export class CopyUpkeep {
  private readonly options: UpkeepOptions;
  private last = Number.NEGATIVE_INFINITY;
  private looking: Promise<Tidied> | null = null;

  constructor(options: UpkeepOptions) {
    this.options = { told: new Set(), ...options };
  }

  due(): void {
    if (this.looking) return;
    const now = (this.options.now ?? Date.now)();
    const home = homeOf(this.options.project);
    const low =
      existsSync(home) &&
      (this.options.freeBytes ?? freeOn(home))() < ENOUGH_ROOM_BYTES;
    if (now - this.last < (low ? LOW_EVERY_MS : EVERY_MS)) return;
    this.last = now;
    void this.now().catch(() => undefined);
  }

  // The look under way, if any, ended (for the tests).
  async settled(): Promise<void> {
    await this.looking;
  }

  // Looks now.
  async now(): Promise<Tidied> {
    this.looking ??= tidyCopies(this.options).finally(() => {
      this.looking = null;
    });
    return await this.looking;
  }
}
