// One writer at a time on the runs file, across the factory's processes:
// every change reads the file, changes it and writes it back, so two at once
// would keep only the last one's records. The lock is a folder next to the
// file (making a folder either works or says it exists); one left behind by
// a process that died is taken over after a while.

import { mkdirSync, rmSync, statSync } from "node:fs";

const STALE_AFTER = 10_000;
const held = new Map<string, number>();

function pause(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function take(lock: string): void {
  for (;;) {
    try {
      mkdirSync(lock);
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    try {
      if (Date.now() - statSync(lock).mtimeMs > STALE_AFTER)
        rmSync(lock, { recursive: true, force: true });
    } catch {
      // The holder just let go: try again.
    }
    pause(5);
  }
}

// Runs `change` with the file to itself; inside it, taking the lock again
// (a change that calls another) is free.
export function withRunsLock<T>(file: string, change: () => T): T {
  const lock = file + ".lock";
  const depth = held.get(lock) ?? 0;
  if (depth === 0) take(lock);
  held.set(lock, depth + 1);
  try {
    return change();
  } finally {
    if (depth === 0) {
      held.delete(lock);
      rmSync(lock, { recursive: true, force: true });
    } else held.set(lock, depth);
  }
}
