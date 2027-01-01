// The computer's cores, shared between everything that tests on it (decision
// 1163). A permit is a file naming the process that holds it, in one folder
// for the whole computer: a test file takes one before it runs and gives it
// back when it ends, so a check alone gets all of them and several get their
// part, worked out again each time one begins or ends. As many as the computer
// has cores, with memory kept for the person at the computer and the agents'
// browsers. No core is kept back: a full run can fill them all.
//
// The run of cards being merged goes first (KOBBLE_GOES_FIRST): while its
// mark is there, the others take only a small share of the turns, so they keep
// moving, and it takes the rest. What is running is never stopped.

import { randomUUID } from "node:crypto";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, homedir, totalmem } from "node:os";
import { join } from "node:path";

import { availableMemory } from "./free-memory.ts";

const GB = 2 ** 30;
// Memory kept for the computer and its browsers, and what one test file
// needs with the programs it starts.
const KEPT_MEMORY = 8 * GB;
const EACH_MEMORY = GB;
// With less free than this, nobody starts beside another.
const LOW_MEMORY = 1.5 * GB;

// One folder for everything on this computer: the temporary folder differs
// between programs, the user's own folder does not.
export const coresFolder = () =>
  process.env.KOBBLE_CORES_FOLDER ??
  join(homedir(), ".software-factory", "cores");

// Set for the checks of the run that goes first: they take the turns the
// others leave.
export const GOES_FIRST = "KOBBLE_GOES_FIRST";

// The others' share of the turns while a run goes first: a quarter, at least
// one. With one turn there is nothing to share, and nobody goes first.
export function coreShare(slots = coreSlots()): number {
  return slots > 1 ? Math.max(1, Math.floor(slots / 4)) : slots;
}

// How many test files run at once on this computer.
export function coreSlots(
  cores = availableParallelism(),
  memory = totalmem(),
): number {
  const byMemory = Math.floor((memory - KEPT_MEMORY) / EACH_MEMORY);
  return Math.max(1, Math.min(cores, byMemory));
}

// A check that is running, until it is given back.
export function holdCheck(folder = coresFolder()): () => void {
  return mark(folder, "check");
}

// A run that goes first, until it is given back or its process is gone.
export function holdFirst(folder = coresFolder()): () => void {
  return mark(folder, "first");
}

// Whether a run that goes first is there now.
export function firstGoing(folder = coresFolder()): boolean {
  return marks(folder, "first") > 0;
}

// A file that says something of this process, until it is taken back.
function mark(folder: string, kind: string): () => void {
  mkdirSync(folder, { recursive: true });
  const mine = join(folder, `${kind}-${String(process.pid)}-${randomUUID()}`);
  writeFileSync(mine, String(process.pid));
  return () => {
    rmSync(mine, { force: true });
  };
}

// How many of these marks a live process holds.
function marks(folder: string, kind: string): number {
  try {
    return readdirSync(folder)
      .filter((name) => name.startsWith(`${kind}-`))
      .filter((name) => isHeld(join(folder, name))).length;
  } catch {
    return 0;
  }
}

// Tells when a run that goes first starts to hold this one back, and when it
// no longer does; returns how to stop looking.
export function whenHeldBack(
  changed: (held: boolean) => void,
  folder = coresFolder(),
  everyMs = 2000,
): () => void {
  let held = false;
  const look = () => {
    const now = coreShare() < coreSlots() && firstGoing(folder);
    if (now !== held) changed(now);
    held = now;
  };
  look();
  const timer = setInterval(look, everyMs);
  timer.unref();
  return () => {
    clearInterval(timer);
  };
}

// For a test tool that takes no permits (Vitest reads VITEST_MAX_WORKERS):
// its part of the slots among the checks running now, and no more than the
// small share while another run goes first; none while it is the only one,
// so the tool decides as it did.
export function sharedWorkers(
  folder = coresFolder(),
  slots = coreSlots(),
  first = false,
): number | undefined {
  const running = marks(folder, "check");
  const part =
    running > 1 ? Math.max(1, Math.floor(slots / running)) : undefined;
  if (first || coreShare(slots) === slots || !firstGoing(folder)) return part;
  return Math.min(part ?? slots, coreShare(slots));
}

export type CoreOptions = {
  slots?: number;
  free?: () => number;
  pollMs?: number;
  // This run goes first.
  first?: boolean;
  // How many of the turns the others may hold while a run goes first.
  share?: number;
};

// Waits for a permit; how to give it back.
export async function takeCore(
  folder: string,
  {
    slots = coreSlots(),
    free = availableMemory,
    pollMs = 100,
    first = false,
    share = coreShare(slots),
  }: CoreOptions = {},
): Promise<() => void> {
  mkdirSync(folder, { recursive: true });
  // Said while one of the others waits, so the first run leaves it its share.
  let waiting: (() => void) | undefined;
  try {
    for (;;) {
      const turns = open(folder, slots, share, first);
      const taken = tryTake(turns, free);
      if (taken) return taken;
      if (!first) waiting ??= mark(folder, "waits");
      // Not all at the same moment again.
      await new Promise((done) =>
        setTimeout(done, pollMs * (0.5 + (process.pid % 10) / 10)),
      );
    }
  } finally {
    waiting?.();
  }
}

type Turns = { files: string[]; mine: string[] };

// All the turns, and those this one may take now, in the order it tries them.
function open(
  folder: string,
  slots: number,
  share: number,
  first: boolean,
): Turns {
  const files = Array.from({ length: slots }, (_, at) =>
    join(folder, `core-${String(at)}`),
  );
  if (share >= slots) return { files, mine: files };
  // The first run takes from the top, and leaves the others' share to them
  // only while one of them waits: alone it gets everything.
  if (first) {
    const left = marks(folder, "waits") > 0 ? share : 0;
    return { files, mine: files.slice(left).reverse() };
  }
  return {
    files,
    mine: firstGoing(folder) ? files.slice(0, share) : files,
  };
}

function tryTake(
  { files, mine }: Turns,
  free: () => number,
): (() => void) | null {
  const held = files.filter(isHeld);
  // Memory is asked only when a core is open: on macOS that starts a program.
  if (mine.every((file) => held.includes(file))) return null;
  if (held.length > 0 && free() < LOW_MEMORY) return null;
  for (const file of mine) {
    if (held.includes(file)) continue;
    try {
      writeFileSync(file, String(process.pid), { flag: "wx" });
      return () => {
        if (read(file) === String(process.pid)) rmSync(file, { force: true });
      };
    } catch {
      // Another took it just now.
    }
  }
  return null;
}

// Whether a live process holds it; what a gone one left is taken away, by
// one of those looking only (a rename succeeds once).
function isHeld(file: string): boolean {
  const holder = read(file);
  if (holder === null) return false;
  // Just made and not written yet.
  if (holder === "") return true;
  if (isGoing(Number(holder))) return true;
  try {
    const aside = `${file}.${String(process.pid)}`;
    renameSync(file, aside);
    rmSync(aside, { force: true });
  } catch {
    // Another did.
  }
  return false;
}

function read(file: string): string | null {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function isGoing(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Another user's program answers "not allowed": it is going.
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}
