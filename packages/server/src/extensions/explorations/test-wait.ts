// A prototype a persona is testing is not changed under them: anything
// asked of the maker meanwhile waits for the test to end and then starts by
// itself, and a test is not started while the maker is at work on it
// (test-prototype.ts).

import type { KobbleStore } from "@software-factory/core";

import type { TestsPlug } from "../../plugs/tests.ts";
import { prototypeOf } from "./versions.ts";

const LOOK_EVERY_MS = 5000;

// Whether one of these tests (a prototype's) is waiting or running now.
export function testingNow(
  testing: TestsPlug | null,
  tests: readonly string[],
): boolean {
  if (!testing || tests.length === 0) return false;
  return testing
    .of([...tests])
    .some((test) => test.status === "queued" || test.status === "running");
}

// Once none of the tests is going on any more, `then`.
export function afterTests(
  testing: () => TestsPlug | null,
  tests: () => readonly string[],
  then: () => void,
): void {
  let done = false;
  const timer = setInterval(() => {
    if (done || testingNow(testing(), tests())) return;
    done = true;
    clearInterval(timer);
    then();
  }, LOOK_EVERY_MS);
  timer.unref();
}

// Whether `start` waits for a test going on now (then it runs once the test
// is done) or can run at once.
function waitsForTests(
  testing: () => TestsPlug | null,
  tests: () => readonly string[],
  start: () => void,
): boolean {
  if (!testingNow(testing(), tests())) return false;
  afterTests(testing, tests, start);
  return true;
}

// A prototype's tests, as the board has them now.
function testsOf(
  store: () => KobbleStore,
  exploration: string,
  key: string,
): () => readonly string[] {
  return () => prototypeOf(store().board(exploration), key)?.tests ?? [];
}

// A maker run on a prototype already there (a change, a variant added,
// digging deeper, a variant kept): asked while a persona tests it, it waits
// for the test and then starts by itself, so the test sees one version, the
// one it started on. Whether it waits.
export function heldForTests(
  on: { store: () => KobbleStore; testing?: () => TestsPlug | null },
  exploration: string,
  key: string,
  start: () => void,
): boolean {
  const later = () => {
    // Taken off the board meanwhile: nothing to make.
    if (prototypeOf(on.store().board(exploration), key)) start();
  };
  const tests = testsOf(on.store, exploration, key);
  return waitsForTests(() => on.testing?.() ?? null, tests, later);
}
