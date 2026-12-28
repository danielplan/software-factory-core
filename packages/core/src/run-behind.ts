// What Kobble starts by itself (an agent with all it runs, a product's
// checks) goes behind the programs of the person at the computer: it takes
// what they leave free, and gives way when they need it. What it starts in
// turn inherits this.

import { constants, setPriority } from "node:os";

export function runBehind(pid: number | undefined): void {
  if (pid === undefined) return;
  try {
    setPriority(pid, constants.priority.PRIORITY_BELOW_NORMAL);
  } catch {
    // It ended already, or the computer allows no change: it runs as it is.
  }
}
