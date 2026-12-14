// Whether this factory still runs the Kobble that is on disk. A process
// keeps the code it started with in memory, while an install replaces the
// files around it: a factory left running after a new Kobble was installed
// serves the new page (read from disk) with its old answers, and the page
// cannot read them (Coval, 11 Dec). Found from where this code is: the
// Kobble package around it (software-factory, in a project's
// node_modules). Run from Kobble's own repository there is none, and the
// question does not come up.

import { CORE_VERSION } from "@software-factory/core";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { CORE_PACKAGE } from "../pin-core.ts";

// A package.json's name and version, or null when it cannot be read.
export function packageIn(
  folder: string,
): { name: string | null; version: string | null } | null {
  const file = join(folder, "package.json");
  if (!existsSync(file)) return null;
  try {
    const read = JSON.parse(readFileSync(file, "utf8")) as {
      name?: unknown;
      version?: unknown;
    };
    return {
      name: typeof read.name === "string" ? read.name : null,
      version: typeof read.version === "string" ? read.version : null,
    };
  } catch {
    return null;
  }
}

// The version of the Kobble package a folder is in, as its package.json
// says now; null outside one.
export function kobbleAround(folder: string): string | null {
  for (let at = folder; ; at = dirname(at)) {
    const found = packageIn(at);
    if (found?.name === CORE_PACKAGE) return found.version;
    if (dirname(at) === at) return null;
  }
}

// True when the Kobble on disk around this code is another one than the
// one this process runs.
export function runsAnOldKobble(from = import.meta.dirname): boolean {
  const onDisk = kobbleAround(from);
  return onDisk !== null && onDisk !== CORE_VERSION;
}

// True when the update changed the Kobble this process runs: the factory
// runs from Kobble's own source inside the project it updates (Kobble's
// own factory), and the changed files touch that source. A merged pull
// request there changes no version, so without this the factory went on
// running the old code after taking the new one.
export function changesOwnSource(
  project: string,
  changed: string[],
  from = import.meta.dirname,
): boolean {
  const inside = from.startsWith(join(project, "packages") + "/");
  return inside && changed.some((file) => file.startsWith("packages/"));
}
