// Bringing into this computer's files what changed elsewhere: on the shared
// branch (another computer) and on main (a person, or a card's review).

import { statSync } from "node:fs";
import { join } from "node:path";

import { type Files, put } from "./files.ts";
import type { Git } from "./git.ts";
import { merge } from "./merge.ts";

export type Fold = {
  git: Git;
  project: string;
  // The files here, changed as they are folded in.
  local: Files;
  // Paths that changed in the same place on both sides.
  clashed: string[];
};

function take(fold: Fold, path: string, text: string | null): void {
  if ((fold.local.get(path) ?? null) === text) return;
  put(fold.project, path, text);
  if (text === null) fold.local.delete(path);
  else fold.local.set(path, text);
}

// When a file was last written here, and last committed there.
async function newerOf(
  fold: Fold,
  path: string,
  commit: string,
): Promise<"ours" | "theirs"> {
  let here = 0;
  try {
    here = statSync(join(fold.project, path)).mtimeMs;
  } catch {
    // Taken away here: theirs is what there is.
  }
  const there = await fold.git.tried(
    "log",
    "-1",
    "--format=%ct",
    commit,
    "--",
    path,
  );
  return here > Number(there) * 1000 ? "ours" : "theirs";
}

// Another computer's changes, from `before` (what both had) to `commit`.
// Without a `before` of the branch's own, nothing is taken as deleted.
export async function foldRemote(
  fold: Fold,
  before: Files,
  commit: string,
  theirs: Files,
  deletions: boolean,
): Promise<void> {
  const paths = new Set([
    ...theirs.keys(),
    ...(deletions ? before.keys() : []),
  ]);
  for (const path of paths) {
    const base = before.get(path) ?? null;
    const there = theirs.get(path) ?? null;
    if (there === base) continue;
    const here = fold.local.get(path) ?? null;
    const merged = await merge(
      here,
      base,
      there,
      await newerOf(fold, path, commit),
    );
    if (merged.clashed) fold.clashed.push(path);
    take(fold, path, merged.text);
  }
}

// What changed on main from one commit to another. A version the memory had
// before is old memory arriving (a card took it along), never a change; any
// other is a person's, and counts as the newest.
export async function foldMain(
  fold: Fold,
  from: string,
  to: string,
  inScope: string[],
  memory: string[],
): Promise<void> {
  const [before, after] = await Promise.all([
    fold.git.filesAt(from, inScope),
    fold.git.filesAt(to, inScope),
  ]);
  const blobs = await fold.git.blobsAt(to, inScope);
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const base = before.get(path) ?? null;
    const there = after.get(path) ?? null;
    if (there === base) continue;
    const blob = blobs.get(path);
    if (blob && (await fold.git.versions(path, memory)).has(blob)) continue;
    const here = fold.local.get(path) ?? null;
    take(fold, path, (await merge(here, base, there, "theirs")).text);
  }
}
