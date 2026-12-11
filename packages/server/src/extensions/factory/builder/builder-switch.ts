// Whether the builder works on this computer, remembered across restarts:
// on until the owner switches it off on the Factory page, and off from then
// on, also after a restart, until switched on again. A team that explores on
// its own computers and builds on a server switches it off once on each of
// them. Kept beside the working copies, as the factory's name is
// (claim.ts): it belongs to this computer, never to git.

import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OFF = "builder-off";

export function builderOnIn(folder: string): boolean {
  return !existsSync(join(folder, OFF));
}

export function rememberBuilder(folder: string, on: boolean): void {
  const file = join(folder, OFF);
  if (on) {
    rmSync(file, { force: true });
    return;
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, "Switched off on the Factory page.\n");
}

// The board work's switch, as this computer last left it, and remembered
// whenever the owner switches it.
export function builderSwitchIn(folder: string): {
  building: boolean;
  rememberBuilder: (on: boolean) => void;
} {
  return {
    building: builderOnIn(folder),
    rememberBuilder: (on) => {
      rememberBuilder(folder, on);
    },
  };
}
