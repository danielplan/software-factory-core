// The repository around a move: what is there before and after it, and where
// a path written in a file points then. Paths are from the project's folder.

import { posix } from "node:path";

import { type Moves, placeAfter, placesBefore } from "./moves.ts";

export const DOCS = "docs";

export type Repo = {
  moves: Moves;
  // Every file and folder, before the move and after it.
  before: Set<string>;
  after: Set<string>;
};

export function repoOf(files: string[], moves: Moves): Repo {
  return {
    moves,
    before: withFolders(files),
    after: withFolders(files.map((file) => placeOf(moves, file))),
  };
}

function withFolders(files: string[]): Set<string> {
  const known = new Set<string>(["."]);
  for (const file of files)
    for (let path = file; !known.has(path); path = posix.dirname(path))
      known.add(path);
  return known;
}

// A path inside docs/, from the one from the project's folder; null when it
// is not in docs/.
export const insideDocs = (path: string): string | null =>
  path.startsWith(`${DOCS}/`) ? path.slice(DOCS.length + 1) : null;

// Where a path from the project's folder is after the move.
export function placeOf(moves: Moves, path: string): string {
  const inside = insideDocs(path);
  return inside === null ? path : `${DOCS}/${placeAfter(moves, inside)}`;
}

// A file the move goes over: where it is after it, and the places its links
// may have been written for, the likeliest first.
export type Page = { to: string; from: string[] };

export function pageOf(repo: Repo, file: string): Page {
  const to = placeOf(repo.moves, file);
  const inside = insideDocs(to);
  const old = inside === null ? [] : placesBefore(inside);
  const before = old.map((path) => `${DOCS}/${path}`);
  return { to, from: [...new Set([file, to, ...before])] };
}

export const wasAt = (page: Page): string => page.from[0] ?? page.to;

export const folderOf = (file: string): string => posix.dirname(file);

// A path from a folder, without a slash at its end.
export const joined = (folder: string, path: string): string =>
  posix.join(folder, path).replace(/(?<=.)\/$/, "");

// The way from one folder to another place, also to one outside the project.
export function between(folder: string, target: string): string {
  const base = "/1/2/3/4/5/6/7/8/9";
  return (
    posix.relative(posix.join(base, folder), posix.join(base, target)) || "."
  );
}

// Where a link of a page leads after the move: of the places it may have
// been written for, the first where it leads somewhere.
export function leadsTo(repo: Repo, page: Page, target: string): string {
  const places = page.from.map((from) =>
    placeOf(repo.moves, joined(folderOf(from), target)),
  );
  return places.find((place) => repo.after.has(place)) ?? places[0] ?? target;
}

// Whether a folder around the file, below the project's own, has a docs/
// with these old folders too (an example project): what the file writes
// about docs/ is about that one.
export function hasOwnDocs(repo: Repo, file: string, inside: string): boolean {
  const old = inside.split("/")[0] ?? "";
  for (let at = folderOf(file); at !== "."; at = folderOf(at))
    if (repo.before.has(posix.join(at, DOCS, old))) return true;
  return false;
}
