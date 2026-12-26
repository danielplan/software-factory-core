// What the tests of programs running on this computer share.

import assert from "node:assert/strict";

// Whether a program is running.
export const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

// How long a test waits for something that will happen, on a computer busy
// with other cards' checks too: under the test's own two minutes
// (scripts/test-flags.mjs), so the test still says what never happened.
export const WAIT_MS = 90_000;

// Says whether a wait that starts now is still in that time.
export function waitTime(): () => boolean {
  const end = Date.now() + WAIT_MS;
  return () => Date.now() < end;
}

// Waits until something is so.
export async function until(done: () => boolean): Promise<void> {
  for (const inTime = waitTime(); inTime() && !done();)
    await new Promise((resolve) => setTimeout(resolve, 50));
  assert.ok(done(), "did not happen in time");
}

// The same, for something that is asked for.
export async function untilAnswer(done: () => Promise<boolean>): Promise<void> {
  for (const inTime = waitTime(); inTime();) {
    if (await done()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  assert.fail("did not happen in time");
}
