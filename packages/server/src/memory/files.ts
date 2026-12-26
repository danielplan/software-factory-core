// The shared memory's files as they are on this computer: the Markdown files
// of factory/memory/ and the product's design pages, which are part of it
// and stay where they are. Paths are from the project's root, with "/".
// A file that is odd (a link, huge, not text) is left alone.

import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";

import {
  COMPANY_FILE,
  designOf,
  FACTORY_FOLDER,
  MEMORY,
  readCompany,
} from "@software-factory/core";

export const MEMORY_PATH = `${FACTORY_FOLDER}/${MEMORY}`;
export const README_PATH = `${MEMORY_PATH}/README.md`;

export type Files = Map<string, string>;

// The most a file may hold: far more than one read in one go.
const MOST_BYTES = 100_000;

export const hasMemory = (project: string): boolean =>
  existsSync(join(project, MEMORY_PATH));

export const inMemory = (path: string): boolean =>
  path.startsWith(`${MEMORY_PATH}/`) && path.endsWith(".md");

export function designPagesOf(project: string): string[] {
  const read = readCompany(join(project, FACTORY_FOLDER, COMPANY_FILE));
  const settings = "company" in read ? read.company : {};
  try {
    return designOf(project, settings)
      .pages.map((path) => posix.normalize(path.split(sep).join("/")))
      .filter((path) => !path.startsWith("..") && !posix.isAbsolute(path));
  } catch {
    return [];
  }
}

// One file's text; null when it is not there or is not a text file.
export function textOf(project: string, path: string): string | null {
  try {
    const file = join(project, path);
    const found = lstatSync(file);
    if (!found.isFile() || found.size > MOST_BYTES) return null;
    const text = readFileSync(file, "utf8");
    return text.includes("\0") ? null : text;
  } catch {
    return null;
  }
}

// The memory's own files, in the order of their paths.
export function memoryPaths(project: string): string[] {
  const root = join(project, MEMORY_PATH);
  if (!existsSync(root)) return [];
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile() && one.name.endsWith(".md"))
    .map((one) =>
      relative(project, join(one.parentPath, one.name)).split(sep).join("/"),
    )
    .sort((a, b) => a.localeCompare(b));
}

// The memory and the design pages, and the other files named (lessons
// carried over from private notes).
export function readMemory(project: string, extra: string[] = []): Files {
  const paths = [
    ...memoryPaths(project),
    ...designPagesOf(project),
    ...extra,
  ];
  const files: Files = new Map();
  for (const path of paths) {
    const text = textOf(project, path);
    if (text !== null) files.set(path, text);
  }
  return files;
}

// Writes a file, or takes it away (null).
export function put(
  project: string,
  path: string,
  text: string | null,
): void {
  const file = join(project, path);
  if (text === null) {
    rmSync(file, { force: true });
    return;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
