// The situations a project names for its prototype's own demo
// (`prototype.situations` in factory.json), for a product with no `world`
// folder: switching one runs the reset command with FACTORY_SITUATION=<key>
// (mode.ts). None while it names none, has no reset command to switch them
// with, or its company file cannot be read.

import { join, relative } from "node:path";

import { readCompany } from "@software-factory/core";

import { Refused } from "../refused.ts";
import { companyOf } from "./copies.ts";

export type OwnSituation = { key: string; name: string };

export function ownSituations(root: string): OwnSituation[] {
  try {
    const prototype = companyOf(root).prototype;
    return prototype?.reset ? (prototype.situations ?? []) : [];
  } catch (error) {
    if (error instanceof Refused) return [];
    throw error;
  }
}

// The situation a run is in: the one it was switched to, else the first;
// none when the project names none.
export function pickedSituation(
  root: string,
  run: { situation?: string },
): string | null {
  const names = ownSituations(root);
  return (
    names.find((one) => one.key === run.situation)?.key ?? names[0]?.key ?? null
  );
}

// The key of a situation the project names; refused with the ones it names.
export function namedSituation(root: string, key: string): string {
  const names = ownSituations(root);
  if (names.some((one) => one.key === key)) return key;
  throw new Refused(
    names.length === 0
      ? "This prototype has no situations: the project names them as prototype.situations in factory.json."
      : `There is no situation ${key}. The situations: ${names.map((one) => one.key).join(", ")}.`,
  );
}

// The keys of the situations a copy of the project's code knows: the ones its
// own company file names for its prototype (a branch older than the
// situations names none, and its demo ignores them). Nothing is told when
// the copy has no company file to read, so nothing is held back.
export function knownIn(
  project: string,
  root: string,
  folder: string,
): string[] | undefined {
  const read = readCompany(
    join(folder, relative(project, root), "factory.json"),
  );
  if ("problem" in read) return undefined;
  return (read.company.prototype?.situations ?? []).map(({ key }) => key);
}
