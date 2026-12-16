// A prototype's copy of the code as a working copy: made when it is not
// there yet (once the disk has room for it), with the project's installed
// packages.

import { existsSync, rmSync } from "node:fs";
import { basename, dirname } from "node:path";

import { Workspace } from "@software-factory/core";

import { baseBranchOf } from "../base-branch.ts";
import { roomProblem, shortOfRoom } from "../disk-room.ts";
import { Refused } from "../refused.ts";
import { copyProblem, git, homeOf, type PrototypeCopy } from "./copies.ts";
import { bringPackages } from "./packages.ts";
import { tidyCopies } from "./upkeep.ts";

// A version's copy as a working copy (core's Workspace), with the project's
// installed packages: made when it is not there yet, on the version's branch
// (this computer's, else the one a teammate pushed to origin), or a new
// branch from the latest main. Below the room a copy needs, copies nobody
// uses are tidied first; when there is still too little, the copy is not
// made and the reason is said in words.
export async function versionWorkspace(
  project: string,
  copy: PrototypeCopy,
  // The disk's free space (the tests give their own).
  free?: () => number,
): Promise<Workspace> {
  const baseBranch = await baseBranchOf(project);
  const workspace = new Workspace(
    {
      source: project,
      workspaces: dirname(copy.folder),
      baseBranch,
    },
    basename(copy.folder),
  );
  if (!existsSync(copy.folder)) {
    await roomForCopy(project, copy, free);
    try {
      await workspace.prepareLocalBranch(copy.branch);
    } catch (error) {
      // A half-made copy (on the base branch, say) must not stay, or the
      // next start would take it for the version.
      forgetCopy(project, copy.folder);
      const message = error instanceof Error ? error.message : String(error);
      throw new Refused(
        `The copy of ${copy.name} could not be made: ${copyProblem(message, baseBranch)}`,
      );
    }
  }
  // Its installed packages, cloned from the project's (packages.ts); a
  // clone under way is waited for.
  await bringPackages(project, copy.folder);
  return workspace;
}

// Room for the copy, tidying the project's prototype copies first when the
// disk is short (the ones nobody used for an hour go, never one with
// changes or a program in it).
async function roomForCopy(
  project: string,
  copy: PrototypeCopy,
  free: (() => number) | undefined,
): Promise<void> {
  const short = await shortOfRoom({
    folder: homeOf(project),
    ...(free ? { free } : {}),
    tidy: () =>
      tidyCopies({
        project,
        finished: () => false,
        busy: () => false,
        days: () => 0,
      }),
  });
  if (short !== null)
    throw new Refused(
      `The copy of ${copy.name} could not be made: ${roomProblem(short)}`,
    );
}

function forgetCopy(project: string, folder: string): void {
  try {
    git(project, ["worktree", "remove", "--force", folder]);
  } catch {
    rmSync(folder, { recursive: true, force: true });
    try {
      git(project, ["worktree", "prune"]);
    } catch {
      // Nothing to forget.
    }
  }
}
