// The folders of the projects whose factory has run on this computer, kept
// in a list of its own in Kobble's home folder (`factories.json`). The hub
// reads it for one thing: tidying those projects' copies while their
// factory is closed. Being in it does not show a project in the hub (that
// is `projects.json`), and a folder that is gone is skipped by whoever
// reads it.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const KNOWN_FOLDERS_FILE = "factories.json";

// The folders noted so far, in the order they were noted; none when the
// file is not there or cannot be read.
export function notedFolders(home: string): string[] {
  try {
    const read = JSON.parse(
      readFileSync(join(home, KNOWN_FOLDERS_FILE), "utf8"),
    ) as { folders?: unknown };
    return Array.isArray(read.folders)
      ? read.folders.filter((one): one is string => typeof one === "string")
      : [];
  } catch {
    return [];
  }
}

// Notes the project's folder, once: a folder already there stays as it is.
// A list that cannot be written is no reason to stop a factory.
export function noteFactory(home: string, folder: string): void {
  try {
    const where = resolve(folder);
    const folders = notedFolders(home);
    if (folders.includes(where)) return;
    if (!existsSync(home)) mkdirSync(home, { recursive: true });
    writeFileSync(
      join(home, KNOWN_FOLDERS_FILE),
      `${JSON.stringify({ folders: [...folders, where] }, null, 2)}\n`,
    );
  } catch {
    // Nothing to note it in; the factory runs all the same.
  }
}
