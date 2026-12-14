// 0.15.34: a prototype can start over with its data made again from the
// demo, through `prototype.reset` in factory.json. The command is the
// project's own (its start with the flag that makes the data again), so the
// upgrade cannot write it: it says so in a line, and the factory also files
// a card for the builder (Keep the prototype setup working).

import { companyOf } from "./company-of.ts";

export function prototypeResetSaid({ root }: { root: string }): {
  done: string[];
  left: string[];
} {
  const prototype = companyOf(root).prototype;
  if (!prototype || prototype.reset) return { done: [], left: [] };
  return {
    done: [],
    left: [
      "Add `prototype.reset` to factory/factory.json: the command that starts a prototype again with its data made again from the demo (your start command with the flag that reseeds), printing FACTORY_URL like start; without it a prototype has no Start over. The factory files a card for it too.",
    ],
  };
}
