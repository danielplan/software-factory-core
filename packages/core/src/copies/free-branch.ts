// A branch can be checked out in one working copy at a time. A card's branch
// is also where its prototype lives while planning, and a prototype copy that
// is still there would stop the builder from using the branch. Detaching that
// copy at the commit it is on frees the branch and changes no file, so what
// is running there carries on. Only the factory's own copies (in the folders
// it is given) are detached, and a clean copy another factory of the same
// project left (in its `<project>-factory-copies` folder, say a second
// checkout run for an upgrade): a copy anywhere else, or one with work not
// committed, is a person's, who works on the branch by hand, and the branch
// is not taken from them. Every copy is a worktree of one repository, so a
// detached copy's commits stay on the branch.

import { existsSync, realpathSync } from "node:fs";
import { basename, dirname, relative, sep } from "node:path";

import { run } from "../processes.ts";

// The branch is checked out in a copy that is not the factory's.
class BranchTaken extends Error {
  readonly branch: string;
  readonly where: string;

  constructor(branch: string, where: string) {
    super(
      `The branch ${branch} is open in ${where}, which is not one of the factory's copies.`,
    );
    this.branch = branch;
    this.where = where;
  }
}

// The copies, other than `keep`, that have the branch checked out.
async function holders(
  copy: string,
  branch: string,
  keep: string,
): Promise<string[]> {
  const list = await run("git", [
    "-C",
    copy,
    "worktree",
    "list",
    "--porcelain",
  ]);
  const kept = existsSync(keep) ? realpathSync(keep) : keep;
  const found: string[] = [];
  for (const entry of list.split(/\r?\n\r?\n/)) {
    const path = /^worktree (.+)$/m.exec(entry)?.[1];
    const holds = entry.split(/\r?\n/).includes(`branch refs/heads/${branch}`);
    if (path && holds && existsSync(path) && realpathSync(path) !== kept)
      found.push(realpathSync(path));
  }
  return found;
}

function inside(path: string, folders: string[]): boolean {
  return folders.some((folder) => {
    if (!existsSync(folder)) return false;
    const from = relative(realpathSync(folder), path);
    return from !== "" && !from.startsWith(`..${sep}`) && from !== "..";
  });
}

// Another factory's copy of the project: in a folder named
// `<project>-factory-copies`, with nothing left uncommitted.
async function anotherFactorys(path: string): Promise<boolean> {
  if (!basename(dirname(path)).endsWith("-factory-copies")) return false;
  try {
    return (
      (await run("git", ["-C", path, "status", "--porcelain"])).trim() === ""
    );
  } catch {
    return false;
  }
}

// The first copy that is a person's: outside the factory's folders (`own`)
// and not another factory's clean copy.
async function personsOf(
  found: string[],
  own: string[],
): Promise<string | null> {
  for (const path of found)
    if (!inside(path, own) && !(await anotherFactorys(path))) return path;
  return null;
}

// Where the branch is checked out by a person, outside the factory's
// folders (`own`); none when it is not.
export async function heldElsewhere(
  copy: string,
  branch: string,
  keep: string,
  own: string[],
): Promise<string | null> {
  return await personsOf(await holders(copy, branch, keep), own);
}

// Frees the branch for `keep`: the factory's copies that hold it are
// detached; when a copy elsewhere holds it, nothing is touched (BranchTaken).
export async function freeBranch(
  copy: string,
  branch: string,
  keep: string,
  own: string[],
): Promise<void> {
  const found = await holders(copy, branch, keep);
  const elsewhere = await personsOf(found, own);
  if (elsewhere) throw new BranchTaken(branch, elsewhere);
  for (const path of found)
    await run("git", ["-C", path, "checkout", "--quiet", "--detach"]);
}
