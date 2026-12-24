// Whether a continued card has its run file in its copy. The agent writes
// that file itself, so a session that stopped early (to ask, say) can leave
// none, and so can work on another computer that was never pushed. Told to
// read a file that is not there, the builder could stop without building
// anything (#729).

import { relative } from "node:path";

import { runFilesOf, runsFolderOf } from "./run-folder.ts";

export type EarlierWork = {
  // The run file is in the copy.
  hasRunFile: boolean;
  // Where a new one goes, from the copy's top folder.
  runsFolder: string;
};

export function earlierWork(copy: string, card: number): EarlierWork {
  return {
    hasRunFile: runFilesOf(copy, card).length > 0,
    runsFolder: relative(copy, runsFolderOf(copy)),
  };
}
