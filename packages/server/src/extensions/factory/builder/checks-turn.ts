// One check run at a time on this computer. Every card's checks run the
// product's whole verify (its browser suite, its e2e tests against fresh
// databases); several at once, from the copies of one factory or from
// factories side by side, load the computer so much that tests fail by
// their time limits at random. The builders then fix tests that are not
// broken, or ask the owner about time limits. So a run waits its turn: a
// file in the computer's temporary folder holds the process whose checks
// run, and is taken over when that process is gone.

import { readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const WAITING_TURN =
  "Waiting for another card's checks on this computer: they run one at a time";

// The tests keep theirs in a file of their own (KOBBLE_CHECKS_TURN): the
// checks of a card run inside a turn, so a test that runs checks would wait
// for the very run it is part of.
const turnFile = () =>
  process.env.KOBBLE_CHECKS_TURN ?? join(tmpdir(), "kobble-checks-turn");
const POLL_MS = 5_000;
// A turn file that is still empty this long after it was made is left over
// from a process that stopped between making and writing it.
const EMPTY_STALE_MS = 30_000;

export type TurnOptions = {
  file?: string;
  pollMs?: number;
  // Said once, when the run has to wait.
  onWait?: () => void;
};

// Runs the work when it is this run's turn, and gives the turn back after.
export async function inChecksTurn<T>(
  work: () => Promise<T>,
  options: TurnOptions = {},
): Promise<T> {
  const file = options.file ?? turnFile();
  let waited = false;
  while (!(await take(file))) {
    if (!waited) options.onWait?.();
    waited = true;
    await new Promise((done) => setTimeout(done, options.pollMs ?? POLL_MS));
  }
  try {
    return await work();
  } finally {
    await rm(file, { force: true });
  }
}

async function take(file: string): Promise<boolean> {
  try {
    await writeFile(file, String(process.pid), { flag: "wx" });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  if (await heldByLiveProcess(file)) return false;
  await rm(file, { force: true });
  try {
    await writeFile(file, String(process.pid), { flag: "wx" });
    return true;
  } catch {
    return false;
  }
}

async function heldByLiveProcess(file: string): Promise<boolean> {
  const held = await readFile(file, "utf8").catch(() => null);
  if (held === null) return false;
  const pid = Number(held.trim());
  if (held.trim() === "" || !Number.isInteger(pid)) {
    const made = await stat(file).catch(() => null);
    return made !== null && Date.now() - made.mtimeMs < EMPTY_STALE_MS;
  }
  return alive(pid);
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}
