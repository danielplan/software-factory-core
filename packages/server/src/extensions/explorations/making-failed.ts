// A prototype Tinker could not make: its run says why, and who listens is
// told (prototypes.ts).

import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { Told } from "./made.ts";

export function makingFailed(
  mode: PrototypeMode,
  told: Told,
  [exploration, key]: [string, string],
  error: unknown,
): void {
  const problem = error instanceof Error ? error.message : String(error);
  mode.set(exploration, key, {
    making: false,
    activity: null,
    doing: null,
    problem,
  });
  told.failed?.(exploration, key, problem);
}
