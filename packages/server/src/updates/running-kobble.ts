// Whether this factory still runs the Kobble that is on disk. A process
// keeps the code it started with in memory, while an install replaces the
// files around it: a factory left running after a new Kobble was installed
// serves the new page (read from disk) with its old answers, and the page
// cannot read them (Coval, 11 Dec). Found from where this code is: the
// Kobble package around it (software-factory, in a project's
// node_modules). Run from Kobble's source (the source command, for trying
// Kobble out) there is none, and the question does not come up.

import { CORE_VERSION, run } from "@software-factory/core";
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

// The package of Kobble's own repository (the release is `software-factory`).
const SOURCE_PACKAGE = "software-factory-core";

// True when the folder is Kobble's own repository: its factory runs the
// release it pins, never the source around it, and its folder follows main.
export function isKobbleSource(project: string): boolean {
  return packageIn(project)?.name === SOURCE_PACKAGE;
}

// How many pull requests are merged into the folder's code since the
// release this factory runs (its `v<version>` tag), the changes the next
// release brings; 0 when the folder is not Kobble's repository, or the tag
// is not there.
export async function unreleasedChanges(
  project: string,
  version = CORE_VERSION,
  git: (args: string[]) => Promise<string> = (args) =>
    run("git", ["-C", project, ...args]),
): Promise<number> {
  if (!isKobbleSource(project)) return 0;
  try {
    const out = await git([
      "rev-list",
      "--count",
      "--first-parent",
      "--merges",
      `refs/tags/v${version}..HEAD`,
    ]);
    const count = Number.parseInt(out.trim(), 10);
    return Number.isInteger(count) && count > 0 ? count : 0;
  } catch {
    return 0;
  }
}
