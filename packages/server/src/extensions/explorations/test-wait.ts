// A prototype a persona is testing is not changed under them: Doodle's tool
// refuses to start on it meanwhile (prototypes.ts), and a test is not started
// while Doodle builds it (test-prototype.ts).

import type { TestsPlug } from "../../plugs/tests.ts";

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
