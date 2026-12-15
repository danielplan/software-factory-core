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

// Waits (up to ten seconds) until something is so.
export async function until(done: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !done(); i++)
    await new Promise((resolve) => setTimeout(resolve, 50));
  assert.ok(done(), "did not happen in time");
}
