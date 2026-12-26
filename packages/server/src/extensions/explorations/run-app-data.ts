// The made-up data the running app shows (worlds.ts): written by Doodle in
// the product's own tables, or changed row by row. Every card that runs the
// app shows it within seconds.

import {
  KobbleRefused,
  type WorldChange,
  WorldRefused,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import type { ExplorationWorlds } from "./worlds.ts";

export type DataAsked = {
  tables?: Record<string, Record<string, unknown>[]>;
  signed_in?: Record<string, string>;
  grows?: string[];
  changes?: WorldChange[];
};

export function writeData(
  worlds: ExplorationWorlds,
  id: string,
  asked: DataAsked,
): string {
  try {
    return written(worlds, id, asked);
  } catch (error) {
    if (!(error instanceof WorldRefused || error instanceof KobbleRefused))
      throw error;
    throw new Refused(error.message);
  }
}

function written(
  worlds: ExplorationWorlds,
  id: string,
  { tables, signed_in, grows, changes }: DataAsked,
): string {
  if (Boolean(tables) === Boolean(changes))
    throw new Refused("Give tables to write, or changes, exactly one.");
  if (changes) {
    const world = worlds.change(id, null, changes);
    const named = [...new Set(changes.map((one) => one.table))].join(", ");
    return `Changed ${named}: the data is at version ${String(world.version)}.`;
  }
  const all = tables ?? {};
  const unknown = (grows ?? []).filter((one) => !(one in all));
  if (unknown.length > 0)
    throw new Refused(
      `grows names tables that are not there: ${unknown.join(", ")}.`,
    );
  const world = worlds.makeWorld(
    id,
    { tables: all, signed_in: signed_in ?? {}, grows },
    [],
  );
  return `Wrote the made-up data (version ${String(world.version)}).`;
}
