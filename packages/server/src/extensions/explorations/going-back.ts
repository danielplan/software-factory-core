// Going back to an earlier version of a prototype, in its copy of the code:
// that version's files become the prototype's again as a new commit on top
// of its branch, so every later version stays in its history and can be
// gone back to as well. Then it is pushed, like any version.

import { git, versionCopy } from "../../prototypes/copies.ts";
import { versionWorkspace } from "../../prototypes/workspace.ts";
import { Refused } from "../../refused.ts";
import { notShared } from "./making-words.ts";
import type { Made } from "./versions.ts";

export type WentBack = { commit: string; unshared: string | null };

export async function goBackTo(on: {
  project: string;
  exploration: string;
  made: Made;
  commit: string;
  // The new version's commit message.
  words: string;
}): Promise<WentBack> {
  const { made } = on;
  const copy = versionCopy(on.project, on.exploration, made.key, made.branch);
  const workspace = await versionWorkspace(on.project, copy);
  const folder = copy.folder;
  let commit: string;
  try {
    commit = git(folder, ["rev-parse", "--verify", `${on.commit}^{commit}`]);
    git(folder, ["merge-base", "--is-ancestor", commit.trim(), "HEAD"]);
  } catch {
    throw new Refused(
      `Version ${on.commit} is not in the history of prototype ${made.key}.`,
    );
  }
  // What was left unsaved (a maker the factory closed on) is kept first.
  if (git(folder, ["status", "--porcelain"]).trim())
    await workspace.commitAll(
      `Prototype ${made.key} of ${on.exploration}: kept before going back`,
    );
  // The version's files, exactly: what came later is taken out of the
  // copy (its commits stay).
  git(folder, ["read-tree", "-u", "--reset", commit.trim()]);
  const now = await workspace.commitAll(on.words);
  return {
    commit: now,
    unshared: notShared(await workspace.pushBranch(made.branch)),
  };
}
