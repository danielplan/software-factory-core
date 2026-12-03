// Where a test's findings go: a test of the product people use files them
// as signals; a test of a prototype sends them back to the prototype, in
// its exploration, and files no signal.

import type { PersonaTest } from "@software-factory/core";

import type { NewSignal } from "../../plugs/signals.ts";
import type { TestOptions } from "./runs.ts";

// The ids of the signals filed (none for a prototype's test).
export function fileFindings(
  options: Pick<TestOptions, "signals" | "prototypeTested">,
  test: PersonaTest,
  findings: NewSignal[],
): string[] {
  const prototype = test.on && test.on !== "main";
  if (prototype && options.prototypeTested) {
    options.prototypeTested(test, findings);
    return [];
  }
  return (options.signals()?.report(findings) ?? []).map((signal) => signal.id);
}
