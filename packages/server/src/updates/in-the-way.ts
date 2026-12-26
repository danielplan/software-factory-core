// What the factory itself left in the owner's folder, cleared before an
// update so it does not stop it; nothing a person made is lost.
//
// - A file git does not keep, in the new version's way: when it is the same
//   as the new version's, it goes (the new version brings it back); a
//   factory's run file (`factory/runs/`, which only the factory writes: a
//   check's screenshot saved here by an older builder, for one) is moved
//   aside into the repository's own folder, `.git/kobble-leftovers/`. Any
//   other still stops the update, named.
// - A file of the shared memory, as Kobble last saw it: it is kept on the
//   memory's own branch (memory/sync.ts) and written back after the update.
// - A .gitignore the factory added lines to here, when the new version has
//   every one of them: given up, as the new version brings them.

import { mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { SEEN_REF } from "../memory/sync.ts";
import type { Git } from "./project-updates.ts";

const RUNS = `${FACTORY_FOLDER}/runs/`;
const LEFTOVERS = "kobble-leftovers";

// Clears the files git does not keep that are in the new version's way and
// are the factory's own; what it did, in words (none: nothing to do).
export async function clearTheWay(
  git: Git,
  root: string,
  incoming: string,
): Promise<string[]> {
  const coming = await git(["diff", "--name-only", "HEAD", incoming]);
  const loose = await git(["ls-files", "--others", "--exclude-standard"]);
  if (!coming.ok || !loose.ok) return [];
  const touched = new Set(coming.log);
  const inTheWay = loose.log.filter((file) => touched.has(file));
  const same: string[] = [];
  const moved: string[] = [];
  for (const file of inTheWay)
    if ((await sameAs(git, file, incoming)) || (await inMemoryNow(git, file)))
      same.push(file);
    else if (file.startsWith(RUNS)) moved.push(file);
  if (same.length > 0) await git(["clean", "--quiet", "-f", "--", ...same]);
  const aside = moved.length > 0 ? await moveAside(git, root, moved) : null;
  return [
    ...(same.length > 0
      ? [`${String(same.length)} file(s) the new version brings as they are`]
      : []),
    ...(aside
      ? [`${String(moved.length)} run file(s) moved aside to ${aside}`]
      : []),
  ];
}

// Whether the memory holds this file exactly as it is here.
async function inMemoryNow(git: Git, file: string): Promise<boolean> {
  return await sameAs(git, file, SEEN_REF);
}

// The changed files that nothing is lost by giving up: the covered
// .gitignore files and those the memory holds as they are.
export async function givenUp(
  git: Git,
  changed: string[],
  incoming: string,
): Promise<string[]> {
  const kept: string[] = [];
  for (const file of changed) if (await inMemoryNow(git, file)) kept.push(file);
  return [...(await coveredIgnores(git, changed, incoming)), ...kept];
}

// The .gitignore files changed here whose every added line the new version
// has: nothing is lost by taking the new version's.
async function coveredIgnores(
  git: Git,
  changed: string[],
  incoming: string,
): Promise<string[]> {
  const covered: string[] = [];
  for (const file of changed.filter(isIgnoreFile)) {
    const added = await git(["diff", "--unified=0", "HEAD", "--", file]);
    const theirs = await git(["show", `${incoming}:${file}`]);
    if (!added.ok || !theirs.ok) continue;
    const lines = new Set(theirs.log.map((line) => line.trim()));
    const mine = added.log
      .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
      .map((line) => line.slice(1).trim())
      .filter((line) => line !== "");
    if (mine.every((line) => lines.has(line))) covered.push(file);
  }
  return covered;
}

function isIgnoreFile(file: string): boolean {
  return file === ".gitignore" || file.endsWith("/.gitignore");
}

async function sameAs(
  git: Git,
  file: string,
  incoming: string,
): Promise<boolean> {
  const [here, theirs] = await Promise.all([
    git(["hash-object", "--", file]),
    git(["rev-parse", `${incoming}:${file}`]),
  ]);
  return here.ok && theirs.ok && here.log[0] === theirs.log[0];
}

// Into the repository's own folder, where git never looks and nothing is in
// the way, one folder per update; where, said.
async function moveAside(
  git: Git,
  root: string,
  files: string[],
): Promise<string | null> {
  const gitDir = await git(["rev-parse", "--absolute-git-dir"]);
  if (!gitDir.ok || !gitDir.log[0]) return null;
  const stamp = new Date().toISOString().replaceAll(":", "-");
  const folder = join(gitDir.log[0], LEFTOVERS, stamp);
  for (const file of files) {
    const to = join(folder, file);
    mkdirSync(dirname(to), { recursive: true });
    renameSync(join(root, file), to);
  }
  return `.git/${LEFTOVERS}/${stamp}/`;
}
