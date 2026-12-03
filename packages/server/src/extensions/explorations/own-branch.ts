// A new prototype's branch is its own. Branches are shared by every copy of
// the project, but where the explorations are not in git (a public
// repository) another copy numbers them from X-1 again: a branch
// proto/X-1-a left by that earlier X-1, here or on origin, would hand the
// maker its old code. So a new prototype takes the first free name:
// proto/X-1-a, else proto/X-1-a-2, -3 … and keeps it on the board.

import { spawnSync } from "node:child_process";

import type { Board } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { withThing } from "./board-things.ts";
import { prototypeOf } from "./versions.ts";

export function withOwnBranch(
  project: string,
  board: Board,
  key: string,
): Board {
  const made = prototypeOf(board, key);
  if (!made) return board;
  const branch = freeBranch(project, made.branch);
  return branch === made.branch ? board : withThing(board, { ...made, branch });
}

export function freeBranch(project: string, branch: string): string {
  for (let number = 1; ; number += 1) {
    const name = number === 1 ? branch : `${branch}-${String(number)}`;
    if (!taken(project, name)) return name;
  }
}

function taken(project: string, name: string): boolean {
  return [`refs/heads/${name}`, `refs/remotes/origin/${name}`].some(
    (ref) =>
      spawnSync(GIT, ["rev-parse", "--verify", "--quiet", ref], {
        cwd: project,
        stdio: "ignore",
      }).status === 0,
  );
}
