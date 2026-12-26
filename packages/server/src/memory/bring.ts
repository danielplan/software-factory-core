// A card's branch starts with the newest memory, so the files stand in its
// pull request, can be corrected there, and the project is complete without
// Kobble. Only what may be shared (sharing.ts), from the same commit the
// shared branch is pushed from; what the card changed itself stays.

import { run } from "@software-factory/core";

import { baseBranchOf } from "../base-branch.ts";
import {
  designPagesOf,
  type Files,
  MEMORY_PATH,
  put,
  textOf,
} from "./files.ts";
import { Git } from "./git.ts";
import { merge } from "./merge.ts";
import { SHARED_REF } from "./sync.ts";

const MESSAGE = "Bring in the shared memory";

export async function bringMemory(copy: string): Promise<void> {
  const git = new Git(copy);
  const shared = await git.commit(SHARED_REF);
  if (!shared) return;
  if ((await git.run(["status", "--porcelain"])).trim() !== "") return;
  const base = await baseBranchOf(copy);
  const main = (await git.commit(`refs/remotes/origin/${base}`)) ?? base;
  // What the branch had last: the memory it last took, else main's.
  const since =
    (await takenBefore(git, main)) ??
    (await git.run(["merge-base", "HEAD", main])).trim();
  const scope = [MEMORY_PATH, ...designPagesOf(copy)];
  const theirs = await git.filesAt(shared, scope);
  const had = await git.filesAt(since, scope);
  const changed = await apply(copy, theirs, had);
  changed.push(...(await takeAway(git, copy, theirs, had, since)));
  if (changed.length === 0) return;
  await git.run(["add", "--all", "--", ...changed]);
  await run(
    "git",
    ["-C", copy, "commit", "--quiet", "-m", MESSAGE, "-m", `From ${shared}`],
    { env: { LEFTHOOK: "0" } },
  );
}

// The memory's commit the branch took last, named in its commit.
async function takenBefore(git: Git, main: string): Promise<string | null> {
  const message = await git.run([
    "log",
    "-1",
    "--format=%b",
    `--grep=^${MESSAGE}$`,
    `${main}..HEAD`,
  ]);
  const from = /^From ([0-9a-f]{40,64})$/m.exec(message)?.[1];
  return from ? await git.commit(from) : null;
}

async function apply(
  copy: string,
  theirs: Files,
  had: Files,
): Promise<string[]> {
  const changed: string[] = [];
  for (const [path, text] of theirs) {
    const base = had.get(path) ?? null;
    if (text === base) continue;
    const ours = textOf(copy, path);
    const merged = await merge(ours, base, text, "ours");
    if (merged.text === ours) continue;
    put(copy, path, merged.text);
    changed.push(path);
  }
  return changed;
}

// A file somebody had taken away: it was shared before and no longer is.
async function takeAway(
  git: Git,
  copy: string,
  theirs: Files,
  had: Files,
  since: string,
): Promise<string[]> {
  const gone = [...had].filter(
    ([path, text]) => !theirs.has(path) && textOf(copy, path) === text,
  );
  if (gone.length === 0) return [];
  const blobs = await git.blobsAt(
    since,
    gone.map(([path]) => path),
  );
  const taken: string[] = [];
  for (const [path] of gone) {
    const versions = await git.versions(path, [SHARED_REF]);
    if (!versions.has(blobs.get(path) ?? "")) continue;
    put(copy, path, null);
    taken.push(path);
  }
  return taken;
}
