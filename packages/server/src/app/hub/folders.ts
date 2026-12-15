// The folders on this computer, for picking a project's folder in the
// page: one folder's sub-folders, each saying whether it is a repository
// or already has a factory. Hidden folders and the ones nobody builds in
// are left out.

import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

import { FACTORY_FOLDER, hasFactory } from "@software-factory/core";

import { Refused } from "../../refused.ts";

export type FolderEntry = {
  name: string;
  path: string;
  repository: boolean;
  factory: boolean;
};

export type FolderListing = {
  path: string;
  // The folder above; none at the top of the disk.
  parent: string | null;
  name: string;
  repository: boolean;
  factory: boolean;
  folders: FolderEntry[];
};

const LEFT_OUT = new Set(["node_modules", "Library", "Applications"]);

function isFolder(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function entryOf(path: string): Omit<FolderEntry, "name" | "path"> {
  return {
    repository: existsSync(join(path, ".git")),
    factory: hasFactory(join(path, FACTORY_FOLDER)),
  };
}

// What is in the folder (the home folder when none is named).
export function listFolders(asked: string | null): FolderListing {
  const path = resolve(asked?.trim() || homedir());
  if (!isFolder(path)) throw new Refused(`There is no folder at ${path}.`);
  let names: string[];
  try {
    names = readdirSync(path);
  } catch {
    throw new Refused(`Kobble may not look into ${path}.`);
  }
  const folders = names
    .filter((name) => !name.startsWith(".") && !LEFT_OUT.has(name))
    .map((name) => join(path, name))
    .filter(isFolder)
    .map((folder) => ({
      name: basename(folder),
      path: folder,
      ...entryOf(folder),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const parent = dirname(path);
  return {
    path,
    parent: parent === path ? null : parent,
    name: basename(path) || path,
    ...entryOf(path),
    folders,
  };
}
