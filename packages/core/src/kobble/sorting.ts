// What Sieve, the sorter, last suggested for the new signals: groups that
// belong together, each with what to do with it (fix, explore, dismiss or
// wait). In signals/.sorting.json, beside the signals and like them out of
// git (ignored.ts): the groups name signals only this computer has.
// Sieve only suggests; a person decides, group by group.

import { existsSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import { KobbleRefused, readJson, writeAtomically } from "./files.ts";
import { type Sorting, sortingSchema } from "./schemas.ts";

const SORTING_FILE = join("signals", ".sorting.json");
const NOT_SORTED: Sorting = { at: null, sorted: [], groups: [] };

// root: the factory's kobble/ folder.
export function readSorting(root: string): Sorting {
  const file = join(root, SORTING_FILE);
  if (!existsSync(file)) return NOT_SORTED;
  const parsed = sortingSchema.safeParse(readJson(file, SORTING_FILE));
  if (!parsed.success)
    throw new KobbleRefused(
      `${SORTING_FILE} does not fit: ${z.prettifyError(parsed.error)}`,
    );
  return parsed.data;
}

export function saveSorting(root: string, sorting: Sorting): void {
  writeAtomically(join(root, SORTING_FILE), sortingSchema.parse(sorting));
}
