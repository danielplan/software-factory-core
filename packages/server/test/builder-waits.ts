import type { BoardWork } from "../src/extensions/factory/builder/board-work.ts";

// Waits until `done` holds. The limit is a time and a generous one: these
// waits run real git, and with other copies testing at the same time a step
// that takes a second alone can take twenty. Under the test's own limit
// (scripts/test-flags.mjs), so a wait that never ends says what it waited for.
const WAIT_LIMIT_MS = 100_000;

export async function until(
  done: () => boolean | Promise<boolean>,
  what: string,
) {
  const end = performance.now() + WAIT_LIMIT_MS;
  while (performance.now() < end) {
    await new Promise((again) => setTimeout(again, 25));
    if (await done()) return;
  }
  throw new Error(what);
}

export async function settled(work: BoardWork) {
  const idle = () => {
    const view = work.view();
    return !view.builder.working && view.coach.working === null;
  };
  await until(async () => {
    if (!idle() || work.merges.working()) return false;
    await work.refresh();
    return idle();
  }, "The work did not settle.");
}
