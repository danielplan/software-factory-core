// What making a version gave: committed and pushed (so a teammate opens it
// too; the board says when it could not be), shown on the board as ready or
// stopped, and told to the kobold who talks with the team.

import type { Claude, Workspace } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import { commitWords, notShared, stopped } from "./making-words.ts";
import type { Runs } from "./looks.ts";
import type { Made } from "./versions.ts";

// A prototype the maker finished: its name, its thing on the board, what
// the maker said it did, the files it changed, and whether it runs.
export type MadeReport = {
  name: string;
  thing: string;
  said: string;
  files: string;
  runs: Runs;
};

export type Ready =
  ((exploration: string, key: string, made: MadeReport) => void) | null;

// Who is told when a prototype could not be made, and why, so nobody keeps
// saying it is on its way.
export type Failed =
  ((exploration: string, key: string, why: string) => void) | null;

// Both, as the prototypes are told them.
export type Told = { ready: Ready; failed: Failed };

export async function finishMaking(on: {
  mode: PrototypeMode;
  workspace: Workspace;
  exploration: string;
  made: Made;
  change: string | undefined;
  result: Awaited<ReturnType<Claude["run"]>>;
  ready: Ready;
  failed: Failed;
  // Started and its page asked, once it is made.
  runs: () => Promise<Runs>;
}): Promise<void> {
  const { mode, workspace, exploration, made, change, result } = on;
  await workspace.commitAll(
    commitWords(exploration, made, change, result.ok ? result.text : ""),
  );
  const unshared = notShared(await workspace.pushBranch(made.branch));
  const problem = result.ok
    ? unshared
    : stopped(result.error, made.branch, unshared);
  mode.set(exploration, made.key, {
    making: false,
    activity: null,
    doing: null,
    problem,
  });
  if (!result.ok) on.failed?.(exploration, made.key, problem ?? "");
  if (result.ok)
    on.ready?.(exploration, made.key, {
      name: change ? `changed: ${change}` : made.name,
      thing: made.id,
      said: result.text.trim().slice(0, 3000),
      files: (await workspace.changes()).slice(0, 2000),
      runs: await on.runs(),
    });
}

// What the kobold who talks with the team hears of a prototype made: the
// maker's words, the files it changed, and whether it runs. It tells the
// team in a line and hands it to them to try; it does not send changes of
// its own (a short path: the team says what to change next).
export function reviewWords(key: string, made: MadeReport): string {
  const { page, problem } = made.runs;
  const runs = page
    ? `It starts and its page answers (${page}).`
    : `It does not start: ${problem ?? "nothing answered"}. Say so in one line, do not call it ready to try, and offer to have it fixed (change_prototype) when the team wants.`;
  const report = [
    `Prototype ${key} (${made.name}) is made.`,
    made.said ? `The maker who built it says:\n${made.said}` : "",
    made.files ? `The files it changed:\n${made.files}` : "",
    runs,
  ]
    .filter(Boolean)
    .join("\n\n");
  return `(Not from the team: ${report}\n\nTell the team in one or two plain lines what changed and where to look, then ask them to try it on the board. Do not ask for changes of your own: what to change next is the team's call. A question you asked before that they have not answered yet is not asked again: at most say in a few words that it is still open.)`;
}

// What the kobold who talks with the team hears of a prototype that could
// not be made: why, and that it must not say it is still on its way.
export function failedWords(key: string, why: string): string {
  return `(Not from the team: Prototype ${key} could not be made, so there is no preview of it. Why, in the factory's words: ${why.slice(0, 600)}\n\nTell the team in one or two plain lines, without the technical words: there is no preview of ${key}, and what that means for them. Never say the maker is still making it. Then offer what they can do next: have it made again (make_prototype) when the reason may pass, or carry on and hand off from the agreed picture.)`;
}

// The same, noted for the next turn while the kobold is answering.
export function failedNote(key: string, why: string): string {
  return `prototype ${key} could not be made, so there is no preview of it (${why.slice(0, 300)}); never say it is still being made`;
}
