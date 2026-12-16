// What a card says when no check ran on its code: a card says "every check
// passes" only when checks ran. Nothing checks the code when no product with
// a verify command holds a changed file (checksFor finds none): the reason is
// said in plain words, with what to add, instead of "every check passes".

import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
} from "@software-factory/core";

import { checksFor } from "./checks.ts";
import { counts } from "./touches.ts";

// Why no check ran for these changes; null when one did.
export function uncheckedReason(
  copy: string,
  available: Available,
  changed: string[],
): string | null {
  if (checksFor(copy, available, changed).length > 0) return null;
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "the factory's files cannot be read here";
  const names = loaded.products
    .filter((product) => counts(copy, product, changed))
    .map((product) => product.name);
  if (names.length === 0) return "the changed files are in no product";
  return `${names.join(" and ")} ${names.length === 1 ? "has" : "have"} no verify command`;
}

// What to add so the next card is checked.
export const ADD_A_CHECK =
  "Add a `verify` command to the product's `product.json` (or name the folder in `alsoChecks` of the product that checks it), so a card is checked before its pull request.";

// The start of the card's sentence about the build: "Built, and every check
// passes" when checks ran, "Built, but no checks ran (why)" when none did;
// `then` joins what follows ("but" after a pass, "and" after no checks); the
// advice goes at the end of the sentence.
export function builtWords(
  none: string | null,
  tense: "passes" | "passed" = "passes",
): { says: string; then: string; advice: string } {
  return none === null
    ? { says: `Built, and every check ${tense}`, then: "but", advice: "" }
    : {
        says: `Built, but no checks ran (${none})`,
        then: "and",
        advice: ` ${ADD_A_CHECK}`,
      };
}
