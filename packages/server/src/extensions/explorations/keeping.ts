// Keeping what is in a prototype's copy on the prototype's branch (decision
// 0091): Doodle changes the files of a copy in any turn, whether or not it
// asked for the prototype again, so a turn's end looks at every copy of the
// exploration, and a hand-off keeps what is left before the copies go. The
// copy is only a place to work in; the branch is where the work is.

import { existsSync } from "node:fs";

import {
  type Board,
  type KobbleStore,
  type Workspace,
  runsApp,
} from "@software-factory/core";

import { versionCopy } from "../../prototypes/copies.ts";
import { versionWorkspace } from "../../prototypes/workspace.ts";
import { Refused } from "../../refused.ts";
import { commitWords } from "./making-words.ts";
import type { Made } from "./versions.ts";

type Where = { project: string; store: () => KobbleStore };

// The board's prototypes whose copy is on this computer, with the copy.
function copiesOf(on: Where, exploration: string) {
  const board: Board = on.store().board(exploration);
  return board.things.flatMap((thing) => {
    if (!runsApp(thing)) return [];
    const copy = versionCopy(on.project, exploration, thing.key, thing.branch);
    return existsSync(copy.folder) ? [{ made: thing, copy }] : [];
  });
}

// The prototypes (their keys) whose copy holds changes its branch does not,
// but the ones left out: what a turn changed without asking for them.
export async function keysWithChanges(
  on: Where,
  exploration: string,
  leftOut: ReadonlySet<string>,
): Promise<string[]> {
  const keys: string[] = [];
  for (const { made, copy } of copiesOf(on, exploration)) {
    if (leftOut.has(made.key)) continue;
    const workspace = await versionWorkspace(on.project, copy);
    if ((await workspace.uncommitted()).length > 0) keys.push(made.key);
  }
  return keys;
}

// What a turn changed, in a few words for the prototype's list of versions:
// Doodle's first sentence of the turn, which says what the team can see now.
export function changeOf(said: string): string {
  const first = said.trim().split(/\n/)[0] ?? "";
  const sentence = /^.*?[.!?](?=\s|$)/.exec(first)?.[0] ?? first;
  const cut =
    sentence.length > 90 ? `${sentence.slice(0, 89).trimEnd()}…` : sentence;
  return cut || "Changed in the chat";
}

// A hand-off: every copy committed and pushed, so the branch the builder
// builds from holds everything. A copy that cannot be kept stops the
// hand-off, with why.
export async function keepAllOf(on: Where, exploration: string): Promise<void> {
  for (const { made, copy } of copiesOf(on, exploration)) {
    const workspace = await versionWorkspace(on.project, copy);
    await keepOne(workspace, exploration, made);
  }
}

async function keepOne(
  workspace: Workspace,
  exploration: string,
  made: Made,
): Promise<void> {
  if ((await workspace.uncommitted()).length > 0)
    await workspace.commitAll(
      commitWords(exploration, made, "what was left in the copy", ""),
    );
  const why = await workspace.pushBranch(made.branch);
  if (why) {
    // Git's own words, their first line.
    const reason = (why.split("\n")[0] ?? why).replace(/^fatal: /, "");
    throw new Refused(
      `The hand-off stopped. Prototype ${made.key}'s changes could not be kept on ${made.branch} (${reason}), so nothing was handed off. Try again once they can be pushed.`,
    );
  }
}
