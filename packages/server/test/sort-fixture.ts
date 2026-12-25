// What the tests of Sieve's sorting start from: the example company's Kobble
// files (only the two signals its persona test filed) and what Sieve says of
// them.

import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

export const ACME = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "examples",
  "acme",
);

export function acme(): { store: KobbleStore; factory: string } {
  const factory = mkdtempSync(join(tmpdir(), "sort-"));
  cpSync(join(ACME, "factory", "kobble"), join(factory, "kobble"), {
    recursive: true,
  });
  // Sieve here goes through the two signals the example's persona test
  // filed, not the ones of the environment's later weeks.
  for (const id of ["S-0004", "S-0005", "S-0007", "S-0010", "S-0011"])
    rmSync(join(factory, "kobble", "signals", `${id}.json`));
  return { store: new KobbleStore(factory), factory };
}

export const SAID = JSON.stringify({
  things: [
    {
      title: "The basket forgets what was in it",
      why: "Clear what to do.",
      signals: ["S-0002"],
      type: "bug",
      topic: "Basket",
      exploration: "X-1",
    },
    {
      title: "Guests cannot plan around the delivery",
      why: "Show the hour, or a window?",
      signals: ["S-0003"],
      type: "wish",
      topic: "Delivery",
    },
  ],
});
