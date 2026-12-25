// What building a version gave: committed and pushed (so a teammate opens it
// too; the board says when it could not be), shown on the board as ready or
// stopped, and told to who listens (the Expert's moments, the plan's steps).
// Doodle built it in its own turn, so it knows what it made.

import { type Workspace, runningName } from "@software-factory/core";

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

// Whether the states of a prototype let it be called ready; `problem` when
// it is not, and will not be (Doodle was sent back as often as it goes).
export type Opened = { ready: boolean; problem?: string };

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
  // The factory opens every state before the prototype is called ready
  // (states-held.ts): whether it is, and why not for good when it is not.
  opened?: () => Promise<Opened>;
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
  const states = await statesOf(on, runs);
  const problem = problemOf(on, notShared(pushed), states);
  mode.set(exploration, made.key, {
    making: false,
    activity: null,
    doing: null,
    problem,
  });
  // Neither ready nor failed while Doodle is sent back with what is wrong
  // with its states (states-held.ts).
  if (result.error || states.problem)
    on.failed?.(exploration, made.key, problem ?? "");
  else if (states.ready) on.ready?.(exploration, made.key, report(on, runs));
}

// A prototype that was made: what is told of it.
function report(
  on: { made: Made; change: string | undefined; result: { text: string } },
  runs: Runs,
): MadeReport {
  const { made, change } = on;
  return {
    act: change ? "change" : "make",
    name: change ? `changed: ${change}` : runningName(made),
    thing: made.id,
    said: on.result.text.trim().slice(0, 3000),
    runs,
  };
}

// Whether its states let it be called ready: asked only of a prototype that
// was made and runs.
async function statesOf(
  on: { result: { error?: string }; opened?: () => Promise<Opened> },
  runs: Runs,
): Promise<Opened> {
  if (on.result.error || !runs.page) return { ready: true };
  return (await on.opened?.()) ?? { ready: true };
}

// What the board says of the prototype once it is made: why Doodle stopped,
// that only this computer has it, or that its states are not right.
function problemOf(
  on: { made: Made; result: { error?: string } },
  unshared: string | null,
  states: Opened,
): string | null {
  const { made, result } = on;
  if (result.error) return stopped(result.error, made.branch, unshared);
  return [unshared, states.problem].filter(Boolean).join(" ") || null;
}
