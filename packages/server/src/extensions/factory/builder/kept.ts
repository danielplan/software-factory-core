// What a card's build keeps with its run (build-runs.ts), so a job that goes
// on later, after a restart too, never does finished work again: that Build
// finished, which code passed the tests, and where Try it looked.

import { createHash } from "node:crypto";
import { relative, sep } from "node:path";

import { run } from "@software-factory/core";

import { MEMORY_PATH } from "../../../memory/files.ts";
import type { Verdict } from "../../../page-view.ts";
import { runsFolderOf } from "./run-folder.ts";

export type Kept = {
  // Build is finished; what it wrote is on the card's page.
  built?: boolean;
  // The commit this round's Build started from.
  since?: string;
  // The word Try it ended with.
  word?: Verdict;
  // Its sentence for the person, with "needs you".
  sentence?: string;
  // The code all tests passed on (codeOf).
  tested?: string;
  // The commit Try it passed on; `stale` when the product was changed for
  // this card since (red tests fixed, a clash with main).
  tried?: { at: string; stale: boolean };
  // Try it looked again in a job that builds nothing (the owner's Merge or
  // Resolve), and the card was not handed to Review since: the changes it
  // asks for, when it does.
  again?: { changes?: string };
};

export class Keeping {
  kept: Kept;
  private readonly save: (kept: Kept) => void;

  constructor(kept: Kept = {}, save: (kept: Kept) => void = () => undefined) {
    this.kept = { ...kept };
    this.save = save;
  }

  // A part given as undefined is forgotten.
  set(more: { [Part in keyof Kept]?: Kept[Part] | undefined }): void {
    this.kept = { ...this.kept, ...more };
    this.save(this.kept);
  }

  // The product changed after it was tried: Try it looks again.
  changedSinceTried(): void {
    const { tried } = this.kept;
    if (tried && !tried.stale) this.set({ tried: { ...tried, stale: true } });
  }
}

// A commit's code: everything in it but the runs' folder and the shared
// memory, so a run file, a picture or something learned after the tests does
// not call for them again.
export async function codeOf(copy: string, ref = "HEAD"): Promise<string> {
  const tree = await run("git", [
    "-C",
    copy,
    "ls-tree",
    "-r",
    "--full-tree",
    ref,
  ]);
  const runs = `${relative(copy, runsFolderOf(copy)).split(sep).join("/")}/`;
  const code = tree.split("\n").filter((line) => {
    const path = line.slice(line.indexOf("\t") + 1);
    return !path.startsWith(runs) && !path.startsWith(`${MEMORY_PATH}/`);
  });
  return createHash("sha256").update(code.join("\n")).digest("hex");
}
