// What building a version gave: committed and pushed (so a teammate opens it
// too; the board says when it could not be), shown on the board as ready or
// stopped, and told to who listens (the Expert's moments, the plan's steps).
// Doodle built it in its own turn, so it knows what it made.

import type { Workspace } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import { commitWords, notShared, stopped } from "./making-words.ts";
import type { Runs } from "./looks.ts";
import type { Made } from "./versions.ts";

// A prototype Doodle finished: its name, its thing on the board, what
// Doodle said it did, and whether it runs.
export type MadeReport = {
  // A new prototype (make), or a change to one that was there.
  act: "make" | "change";
  name: string;
  thing: string;
  said: string;
  runs: Runs;
};

export type Ready =
  ((exploration: string, key: string, made: MadeReport) => void) | null;

// Who is told when a prototype could not be made, and why, so nobody keeps
// saying it is on its way.
export type Failed =
  ((exploration: string, key: string, why: string) => void) | null;

// Who hears a line about a prototype with the team's next words (Doodle).
export type Heard = ((exploration: string, line: string) => void) | null;

// All of them, as the prototypes are told them.
export type Told = {
  // Doodle starts on a prototype (what it was asked: the change, or none
  // for a new one).
  started?: (
    exploration: string,
    key: string,
    change: string | undefined,
  ) => void;
  ready: Ready;
  failed: Failed;
  heard?: Heard;
};

// Nobody told yet.
export const NOBODY_TOLD: Told = { ready: null, failed: null };

export async function finishMaking(on: {
  mode: PrototypeMode;
  workspace: Workspace;
  exploration: string;
  made: Made;
  change: string | undefined;
  // Doodle's last words, and why its turn failed (none: it was answered or
  // stopped by the team, and what was made stays).
  result: { text: string; error?: string };
  ready: Ready;
  failed: Failed;
  // Started when it is not running, and its page asked, once it is made.
  runs: () => Promise<Runs>;
  // The version it made, kept in the prototype's history.
  versioned?: (version: {
    commit: string;
    said: string;
    runs: boolean;
  }) => void;
}): Promise<void> {
  const { mode, workspace, exploration, made, change, result } = on;
  const commit = await workspace.commitAll(
    commitWords(exploration, made, change, result.text),
  );
  // Shared with the team while its page is asked: neither waits for the
  // other.
  const [pushed, runs] = await Promise.all([
    workspace.pushBranch(made.branch),
    on.runs(),
  ]);
  on.versioned?.({
    commit,
    said: result.text.slice(-3000),
    runs: Boolean(runs.page),
  });
  const unshared = notShared(pushed);
  const problem = result.error
    ? stopped(result.error, made.branch, unshared)
    : unshared;
  mode.set(exploration, made.key, {
    making: false,
    activity: null,
    doing: null,
    problem,
  });
  if (result.error) on.failed?.(exploration, made.key, problem ?? "");
  else
    on.ready?.(exploration, made.key, {
      act: change ? "change" : "make",
      name: change ? `changed: ${change}` : made.name,
      thing: made.id,
      said: result.text.trim().slice(0, 3000),
      runs,
    });
}
