// What runs while the factory does, started and stopped together.

import { sweepLeftDatabases } from "./builder/test-database.ts";
import { thisComputersPhones } from "./phone/phones.ts";
import type { TryIts } from "./try-it/run.ts";

// And, once, the test databases a Kobble that crashed left running go.
export function startAll(...parts: { start: () => void }[]): void {
  sweepLeftDatabases();
  for (const part of parts) part.start();
}

export function stopAll(tries: TryIts, ...parts: { stop: () => void }[]): void {
  for (const part of parts) part.stop();
  void tries.stopAll().then(() => thisComputersPhones().closeAll());
}
