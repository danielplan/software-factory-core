// What Sieve, the sorter, made of the new signals when it went through
// them: things that belong together, each to hand off, explore first or
// keep for later, and what the team did with them since. In
// signals/.sorting.json, beside the signals and like them out of git
// (ignored.ts): the things name signals only this computer has. Sieve only
// suggests; a person decides, thing by thing. A file in an earlier shape
// reads as never gone through: going through them again writes it anew.

import { existsSync } from "node:fs";
import { join } from "node:path";

import { readJson, writeAtomically } from "./files.ts";
import { type Sorting, sortingSchema } from "./sort-schemas.ts";

const SORTING_FILE = join("signals", ".sorting.json");
const NOT_SORTED: Sorting = { at: null, sorted: [], groups: [], done: [] };

// root: the factory's kobble/ folder.
export function readSorting(root: string): Sorting {
  const file = join(root, SORTING_FILE);
  if (!existsSync(file)) return NOT_SORTED;
  const parsed = sortingSchema.safeParse(readJson(file, SORTING_FILE));
  return parsed.success ? parsed.data : NOT_SORTED;
}

export function saveSorting(root: string, sorting: Sorting): void {
  writeAtomically(join(root, SORTING_FILE), sortingSchema.parse(sorting));
}
