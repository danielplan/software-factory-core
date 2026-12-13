// What making a version gave: committed and pushed (so a teammate opens it
// too; the board says when it could not be), shown on the board as ready or
// stopped, and told to the conversation, where Doodle says so in its build
// message. Doodle does not take a turn for it: it hears of it with the
// team's next words (chat-news.ts).

import type { Claude, Workspace } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import { commitWords, notShared, stopped } from "./making-words.ts";
import type { Runs } from "./looks.ts";
import type { Made } from "./versions.ts";

// A prototype Doodle finished building: its name, its thing on the board,
// what it said it did, and whether it runs.
export type MadeReport = {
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

// Who is told when Doodle starts building a prototype (what it was asked: the
// change, or none for a new one), and of a change that waits for it.
export type Started =
  | ((exploration: string, key: string, change: string | undefined) => void)
  | null;
export type Queued =
  ((exploration: string, key: string, change: string) => void) | null;

// Who hears a line about a prototype with the team's next words (Doodle).
export type Heard = ((exploration: string, line: string) => void) | null;

// All of them, as the prototypes are told them.
export type Told = {
  started: Started;
  queued: Queued;
  ready: Ready;
  failed: Failed;
  heard?: Heard;
};

// Nobody told yet.
export const NOBODY_TOLD: Told = {
  started: null,
  queued: null,
  ready: null,
  failed: null,
};

export async function finishMaking(on: {
  mode: PrototypeMode;
  workspace: Workspace;
  exploration: string;
  made: Made;
  change: string | undefined;
  result: Awaited<ReturnType<Claude["run"]>>;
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
    commitWords(exploration, made, change, result.ok ? result.text : ""),
  );
  // Shared with the team while its page is asked: neither waits for the
  // other.
  const [pushed, runs] = await Promise.all([
    workspace.pushBranch(made.branch),
    result.ok ? on.runs() : null,
  ]);
  on.versioned?.({
    commit,
    said: result.ok ? result.text.slice(-3000) : "",
    runs: Boolean(runs?.page),
  });
  const unshared = notShared(pushed);
  const problem = result.ok
    ? unshared
    : stopped(result.error, made.branch, unshared);
  mode.set(exploration, made.key, {
    making: false,
    activity: null,
    doing: null,
    problem,
  });
  if (!runs) on.failed?.(exploration, made.key, problem ?? "");
  else
    on.ready?.(exploration, made.key, {
      name: change ? `changed: ${change}` : made.name,
      thing: made.id,
      said: result.text.trim().slice(0, 3000),
      runs,
    });
}

// What Doodle hears of a prototype it built, with the team's next words:
// what it said and whether it runs. Its build message told the team
// already; what to change next is the team's call.
export function madeNote(key: string, made: MadeReport): string {
  const { page, problem } = made.runs;
  const runs = page
    ? "it starts and its page answers"
    : `it does not start (${(problem ?? "nothing answered").slice(0, 300)}); offer to have it fixed (change_prototype) when the team wants`;
  const said = made.said ? `; your last words: ${made.said.slice(0, 600)}` : "";
  return `you finished prototype ${key} (${made.name}) and told the team in the chat; ${runs}${said}`;
}

// The same for a prototype that could not be made.
export function failedNote(key: string, why: string): string {
  return `you could not finish prototype ${key}, so there is no new preview of it (${why.slice(0, 300)}); never say it is still being made`;
}
