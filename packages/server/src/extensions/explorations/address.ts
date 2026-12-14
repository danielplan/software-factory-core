// Where a started prototype runs, for a persona test: its address once it
// answers, on the page it opens on; refused, saying why, when it does not
// start.

import type { KobbleStore } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import { Refused } from "../../refused.ts";
import { running } from "./looks.ts";
import { prototypeOf, shownAddress, type Made } from "./versions.ts";

export async function addressOf(
  mode: PrototypeMode,
  exploration: string,
  key: string,
  made: Made | null,
): Promise<string> {
  const url = await running(mode, exploration, key).catch((error: unknown) => {
    throw new Refused(
      `Prototype ${key} did not start: ${error instanceof Error ? error.message : String(error)}`,
    );
  });
  return shownAddress(url, made);
}

// A prototype's card pointed at the address Doodle found it running at
// (the mode takes only a local one served from the prototype's own copy);
// where the page opens it.
export function addressSet(
  mode: PrototypeMode,
  store: KobbleStore,
  exploration: string,
  key: string,
  address: string,
): string {
  const made = prototypeOf(store.board(exploration), key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  const run = mode.setAddress(exploration, key, address);
  return shownAddress(run.url ?? address, made);
}
