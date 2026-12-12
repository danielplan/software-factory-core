// What a check says on main, kept once for every card built on this
// computer: one file per main commit and check in the computer's temporary
// folder (the same place the checks' turn is kept). The first card that needs
// an answer claims it and runs the check; the others wait for the file
// instead of running the same check themselves. A claim is a file holding the
// process that makes it, taken over when that process is gone.

import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The tests keep theirs in a folder of their own (KOBBLE_MAIN_CHECKS).
const folderOf = () =>
  process.env.KOBBLE_MAIN_CHECKS ?? join(tmpdir(), "kobble-main-checks");
const POLL_MS = 1_000;
const EMPTY_STALE_MS = 30_000;

// What main said to one check, as much as the cards need.
export type MainResult = {
  ok: boolean;
  // The files the failure names; what a card's failure is compared with.
  files: string[];
  // What the check said (its failing lines and last lines).
  shown: string;
  // The card that tells the owner main fails it, when one was filed or found.
  card?: number;
};

export type Wait = { folder?: string; pollMs?: number; onWait?: () => void };

// The answer for this commit and check: the kept one, else the one made by
// `make` (run by this caller alone, however many ask at once). Never throws
// for what is stored; `make` failing gives its claim back and throws.
export async function mainResultOf(
  commit: string,
  check: string,
  make: () => Promise<MainResult>,
  wait: Wait = {},
): Promise<MainResult> {
  const folder = wait.folder ?? folderOf();
  const stem = join(folder, `${commit}-${slug(check)}`);
  await mkdir(folder, { recursive: true });
  let waited = false;
  for (;;) {
    const kept = await read(`${stem}.json`);
    if (kept) return kept;
    if (await claim(`${stem}.claim`)) {
      try {
        const made = await make();
        await writeFile(`${stem}.json`, JSON.stringify(made));
        return made;
      } finally {
        await rm(`${stem}.claim`, { force: true });
      }
    }
    if (!waited) wait.onWait?.();
    waited = true;
    await new Promise((done) => setTimeout(done, wait.pollMs ?? POLL_MS));
  }
}

const slug = (name: string) => name.replace(/[^A-Za-z0-9._-]+/g, "_");

async function read(file: string): Promise<MainResult | null> {
  const text = await readFile(file, "utf8").catch(() => null);
  if (text === null) return null;
  try {
    return JSON.parse(text) as MainResult;
  } catch {
    return null;
  }
}

// Takes the claim when nobody alive holds it.
async function claim(file: string): Promise<boolean> {
  for (let tries = 0; tries < 2; tries++) {
    try {
      await writeFile(file, String(process.pid), { flag: "wx" });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    if (await heldByLiveProcess(file)) return false;
    await rm(file, { force: true });
  }
  return false;
}

async function heldByLiveProcess(file: string): Promise<boolean> {
  const held = await readFile(file, "utf8").catch(() => null);
  if (held === null) return false;
  const pid = Number(held.trim());
  if (!Number.isInteger(pid)) {
    // Still empty: its holder is between making and writing it, unless that
    // was long ago.
    const made = await stat(file).catch(() => null);
    return made !== null && Date.now() - made.mtimeMs < EMPTY_STALE_MS;
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}
