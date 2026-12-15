// The states an exploration's world can start from (states.json beside its
// world.json): the general ones the kobold made from the product's own
// tables, and any it added while thinking the idea through. They stay in the
// exploration, shared by its prototypes; they are never handed to the
// builder, nor kept for later explorations.

import {
  readExplorationFile,
  saveExplorationFile,
} from "./exploration-files.ts";
import { type States, statesSchema } from "./general-world.ts";
import { KobbleRefused } from "./files.ts";
import type { KobbleStore } from "./store.ts";

const STATES_FILE = "states.json";

// The exploration's states; none before the kobold made any.
export function readStates(store: KobbleStore, id: string): States {
  return readExplorationFile(store.root, id, STATES_FILE, statesSchema) ?? {};
}

export function saveStates(
  store: KobbleStore,
  id: string,
  states: States,
): States {
  if (!store.get("explorations", id))
    throw new KobbleRefused(`There is no exploration “${id}”.`);
  return saveExplorationFile(store.root, id, STATES_FILE, statesSchema, states);
}
