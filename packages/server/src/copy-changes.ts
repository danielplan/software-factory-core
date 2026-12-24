// What a copy of the code holds that is not saved. Installed packages never
// count: they are made again from the lock file, so a copy whose only
// change is a `node_modules` entry has nothing to lose. That holds where a
// project's git tracks a link by that name too (installing replaces it with
// a folder, which git then shows as a change). Used by the builder's sweep
// and by the prototypes' upkeep.

import { run } from "@software-factory/core";

// Every `node_modules` at any depth, and what is inside it, left out of git's
// reading of the copy.
const NOT_PACKAGES = [
  ":(exclude,glob)**/node_modules",
  ":(exclude,glob)**/node_modules/**",
];

// Whether the copy has changes not committed (new files too), packages
// apart. When git cannot tell, it has: nothing is taken away on a guess.
export async function changesIn(copy: string): Promise<boolean> {
  try {
    const out = await run("git", [
      "-C",
      copy,
      "status",
      "--porcelain",
      "--",
      ".",
      ...NOT_PACKAGES,
    ]);
    return out.trim() !== "";
  } catch {
    return true;
  }
}

// Takes the copy away. Plain at first (git itself refuses a copy that has
// changes); a copy whose only change is its packages is taken away with
// force, which git would refuse for them. Call it only once `changesIn` said
// no.
export async function removeCopy(source: string, copy: string): Promise<void> {
  try {
    await run("git", ["-C", source, "worktree", "remove", copy]);
  } catch (error) {
    if (await changesIn(copy)) throw error;
    await run("git", ["-C", source, "worktree", "remove", "--force", copy]);
  }
}

// Whether the folder's repository knows a code host.
export const hasOrigin = (folder: string): Promise<boolean> =>
  run("git", ["-C", folder, "remote", "get-url", "origin"]).then(
    () => true,
    () => false,
  );

// Whether the copy has commits the code host does not. A project without an
// origin has them on its own branches. When git cannot tell, it has.
export async function unpushedIn(copy: string): Promise<boolean> {
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  try {
    const known = (await hasOrigin(copy)) ? "--remotes=origin" : "--branches";
    return (await git("rev-list", "-1", "HEAD", "--not", known)).trim() !== "";
  } catch {
    return true;
  }
}
