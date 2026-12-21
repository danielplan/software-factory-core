// What a version's start left behind that nothing tracks any more (the
// factory started again, a start was lost between two others): servers
// still running from the version's copy. They are ended before a new start,
// so one version never has two stacks, and the demo data its start makes
// again is never made under a server that still reads it.

import { appendFileSync } from "node:fs";

import { pidsRunningIn } from "@software-factory/launcher";

// Ends them, and says so in the start log.
export function endStrays(folder: string, own: number | undefined): void {
  let ended = 0;
  for (const pid of pidsRunningIn(folder)) {
    if (pid === own || pid === process.pid) continue;
    try {
      process.kill(pid, "SIGTERM");
      ended += 1;
    } catch {
      // Already gone.
    }
  }
  if (ended > 0) keepStartLog(folder, `ended ${String(ended)} strays`);
}

// What a start said and what happened to it, beside the copy (never in it):
// the next time a prototype misbehaves, what started what is there to read.
export function keepStartLog(folder: string, line: string): void {
  try {
    appendFileSync(
      `${folder}.start.log`,
      `${new Date().toISOString()} ${line}\n`,
    );
  } catch {
    // The log is a help, never a reason to stop.
  }
}
