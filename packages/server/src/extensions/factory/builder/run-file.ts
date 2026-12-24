// Whether a continued card has its run file in its copy. The agent writes
// that file itself, so a session that stopped early (to ask, say) can leave
// none, and so can work on another computer that was never pushed. Told to
// read a file that is not there, the builder could stop without building
// anything (#729).

import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { builtFileName } from "./built-file.ts";
import { checkFileName } from "./check-file.ts";
import { runsFolderOf } from "./copy-products.ts";

export type EarlierWork = {
  // The run file is in the copy.
  hasRunFile: boolean;
  // Where a new one goes, from the copy's top folder.
  runsFolder: string;
};

export function earlierWork(copy: string, card: number): EarlierWork {
  const named = new RegExp(`^issue-${String(card)}(-.*)?\\.md$`);
  // The factory's own files beside the run file are not it.
  const own = [checkFileName(card), builtFileName(card)];
  const runsFolder = runsFolderOf(copy);
  const hasRunFile = [runsFolder, join(copy, "runs")].some(
    (folder) =>
      existsSync(folder) &&
      readdirSync(folder).some(
        (name) => !own.includes(name) && named.test(name),
      ),
  );
  return { hasRunFile, runsFolder: relative(copy, runsFolder) };
}
