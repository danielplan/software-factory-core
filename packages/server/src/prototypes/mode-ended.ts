// What a start command's end means for the version it started.

import { failedWith } from "./start-errors.ts";
import type { VersionRun } from "./version-run.ts";

// The change to make, and whether it had come up (it crashed: one that
// never came up did not). None for a start command that started its servers
// and ended well.
export function endedChange(
  run: VersionRun,
  code: number,
  lines: string[],
): { change: Partial<VersionRun> | null; crashed: boolean } {
  const { state, url } = run;
  if (code !== 0 || state === "running")
    return {
      change: {
        state: "failed",
        ...failedWith(lines),
        ...(code === 0
          ? { problem: "Its start command ended by itself." }
          : {}),
      },
      crashed: state === "running",
    };
  // Never left running with no address to open.
  if (state === "starting" || url === null)
    return {
      change: {
        state: "failed",
        ...failedWith(lines),
        problem:
          "It started, but did not say where: the start command prints a line FACTORY_URL=<address>.",
      },
      crashed: false,
    };
  return { change: null, crashed: false };
}
