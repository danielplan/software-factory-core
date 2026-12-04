// Making one prototype: its copy of the code (it runs meanwhile, so the
// team watches it change), the maker asked with the explore skill and its
// own tool to look, in the conversation it keeps for that prototype; then
// what it made committed, pushed and told (made.ts), and started again only
// when it does not run any more. A short path: one run of the maker, no rounds of looking
// and fixing after it.

import { readFileSync, writeFileSync } from "node:fs";

import {
  type Board,
  type Claude,
  doingOf,
  type Exploration,
  makerModel,
} from "@software-factory/core";

import { versionCopy, versionWorkspace } from "../../prototypes/copies.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import { heardFrom, type Runs } from "./looks.ts";
import { type Failed, finishMaking, type Ready } from "./made.ts";
import { askerFor, type MakerDesk } from "./maker-desk.ts";
import { askFor } from "./making-words.ts";
import { dropAsked, keepAsked } from "./cut-off.ts";
import { codeMaps } from "./product-picture.ts";
import type { Made } from "./versions.ts";
import { startTrouble } from "./keeper.ts";

type MakeOn = {
  project: string;
  root: string;
  claude: Claude;
  mode: PrototypeMode;
  desk: MakerDesk;
  ready: Ready;
  failed: Failed;
  exploration: Exploration;
  board: Board;
  made: Made;
  change: string | undefined;
  // Where to start, from what the kobold who asked for it read.
  start?: string;
  // Works out how to start the app, when the project has no start command.
  setUp: () => Promise<void>;
  // Picked up after the factory closed on it (cut-off.ts).
  resumed?: boolean;
  mark: (now: { opens?: string; states?: string[] }) => void;
  // Whether it starts and its page answers, once it is made.
  runs: () => Promise<Runs>;
  // The version it made, for the prototype's history.
  versioned?: (version: {
    commit: string;
    said: string;
    runs: boolean;
  }) => void;
};

export async function makeOne(on: MakeOn): Promise<void> {
  try {
    await makeWith(on);
  } finally {
    dropAsked(on.project, on.exploration.id, on.made);
  }
}

async function makeWith(on: MakeOn): Promise<void> {
  const { mode, desk, exploration, made, change } = on;
  const { key } = made;
  // Read before it starts again below.
  const trouble = notStartingOf(on);
  const copy = versionCopy(on.project, exploration.id, key, made.branch);
  const workspace = await versionWorkspace(on.project, copy);
  // No start command yet: Tinker works one out first (once, for the whole
  // team), so the prototype can run while it is made.
  if (!mode.canStart()) await on.setUp();
  // It runs while it is made: the team watches it change.
  if (mode.canStart()) mode.start(exploration.id, key).catch(() => undefined);
  // The conversation and what was asked are saved beside the copy at once,
  // so a maker the server closed on continues them after its restart.
  const savedAt = `${copy.folder}.maker-session`;
  const session = sessionKept(on, savedAt);
  const ask = askerFor({
    claude: on.claude,
    folder: copy.folder,
    model: makerModel(on.root),
    session,
    mcp: desk.mcpFor(exploration.id, key),
    onStep: stepsInto(mode, exploration.id, key),
    onFresh: (fresh) => {
      desk.use(exploration.id, key, fresh);
      saveSession(savedAt, fresh);
    },
  });
  const asked = askedOf(on, trouble);
  let result: Awaited<ReturnType<typeof ask>>;
  try {
    result = await ask(asked, false);
    // Not started again: what still runs shows the change already (its
    // page reloads as files change); one that stopped or does not answer
    // is started again once it is made (looks.ts, runsAt).
    if (result.ok)
      heardFrom(result.text, {
        opens: (page) => {
          on.mark({ opens: page });
        },
        states: (states) => {
          on.mark({ states });
        },
      });
  } finally {
    saveSession(savedAt, desk.done(exploration.id, key));
  }
  on.mark({});
  await finishMaking({
    mode,
    workspace,
    exploration: exploration.id,
    made,
    change,
    result,
    ready: on.ready,
    failed: on.failed,
    runs: on.runs,
    ...(on.versioned ? { versioned: on.versioned } : {}),
  });
}

// What the maker is asked, with where it starts when the explorer said.
function askedOf(on: MakeOn, trouble: { notStarting?: string }): string {
  return askFor(on.exploration, on.board, on.made, {
    change: on.change,
    resumed: on.resumed === true,
    maps: codeMaps(on.root, on.project),
    ...(on.start ? { start: on.start } : {}),
    ...trouble,
  });
}

// What went wrong when it last started, when it does not start now, so
// Tinker fixes it with the change.
function notStartingOf(on: MakeOn): { notStarting?: string } {
  const run = on.mode.runOf(on.exploration.id, on.made.key);
  return run.state === "failed" && run.startProblem === null && on.change
    ? { notStarting: startTrouble(run) }
    : {};
}

// The maker's conversation (the one it had, after a restart) and what it is
// asked, both saved before it starts.
function sessionKept(on: MakeOn, savedAt: string) {
  const { exploration, made } = on;
  const session = on.desk.sessionFor(
    exploration.id,
    made.key,
    savedSession(savedAt),
  );
  saveSession(savedAt, session.id);
  keepAsked(on.project, exploration.id, made, on.change);
  return session;
}

// Each step the maker takes, kept with the prototype's run (the last 60).
export function stepsInto(
  mode: PrototypeMode,
  exploration: string,
  key: string,
) {
  return (line: string) => {
    const { steps } = mode.runOf(exploration, key);
    // A line that is not an action (the kobold's own words) leaves the kind.
    const doing = doingOf(line);
    mode.set(exploration, key, {
      activity: line.slice(0, 80),
      ...(doing ? { doing } : {}),
      steps: [...steps, line.slice(0, 200)].slice(-60),
    });
  };
}

function savedSession(file: string): string | null {
  try {
    const id = readFileSync(file, "utf8").trim();
    return /^[\w-]+$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function saveSession(file: string, session: string | null): void {
  if (!session) return;
  try {
    writeFileSync(file, session);
  } catch {
    // Not saved: the next maker after a restart starts a new conversation.
  }
}
