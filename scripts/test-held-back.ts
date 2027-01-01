// What a test run says when it waits for a card being merged, which goes
// first (core: cores.ts).

import {
  GOES_FIRST,
  whenHeldBack,
} from "../packages/core/src/products/cores.ts";

// Says it once while the run goes on; returns how to stop looking.
export function sayHeldBack(env = process.env): () => void {
  if (env[GOES_FIRST] === "1") return () => undefined;
  return whenHeldBack((held) => {
    if (held)
      console.log(
        "A card being merged goes first: these tests get a small share of this computer until it is through.",
      );
  });
}
