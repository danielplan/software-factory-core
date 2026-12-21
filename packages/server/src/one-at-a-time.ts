// What changes a copy's installed packages (the builder installing or
// lending them, a prototype cloning them in) does it one at a time per copy:
// two at once removed and cloned the same `node_modules` under each other
// (ENOENT inside `node_modules.cloning`, ENOTEMPTY on `node_modules`).

import { realpathSync } from "node:fs";

import { OneAtATime } from "./prototypes/one-at-a-time.ts";

const lanes = new OneAtATime();

const keyOf = (copy: string) => {
  try {
    return realpathSync(copy);
  } catch {
    return copy;
  }
};

// Runs `work` once the others on this copy are done; a failure of one never
// stops the next.
export const oneAtATime = <T>(copy: string, work: () => Promise<T>) =>
  lanes.run(keyOf(copy), work);
