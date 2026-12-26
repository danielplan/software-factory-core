import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import {
  type Run,
  sessionFolders,
  sessionsFolderOf,
  sessionsOf,
} from "../src/extensions/factory/looking-back/traces.ts";

// Which of the Claude Code sessions in a copy belong to a card's run: the
// ones that began while it lasted, on its card's branch.

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

const at = (minute: number) =>
  new Date(Date.UTC(2026, 11, 3, 9, minute)).toISOString();

// A copy with its sessions folder, as Claude Code keeps it.
function copy(name: string, copies: string, home: string): string {
  mkdirSync(join(copies, name));
  const sessions = sessionsFolderOf(join(copies, name), home);
  mkdirSync(sessions, { recursive: true });
  return sessions;
}

function folders(name: string) {
  const home = mkdtempSync(join(tmpdir(), `${name}-home-`));
  const copies = mkdtempSync(join(tmpdir(), `${name}-factory-copies-`));
  made.push(home, copies);
  return { home, copies };
}

// A session file: one call from minute `from` to `to`, a line each, with the
// branch Claude Code wrote on each line (none: no branch on the lines), and
// the minute the file was last saved.
function written(
  sessions: string,
  name: string,
  options: { branches?: string[]; from: number; to: number; saved: number },
): string {
  const { branches = [], from, to, saved } = options;
  const call = { type: "tool_use", id: "t", name: "Bash", input: {} };
  const answer = { type: "tool_result", tool_use_id: "t", content: "ok" };
  const lines = [
    { type: "assistant", timestamp: at(from), message: { content: [call] } },
    { type: "user", timestamp: at(to), message: { content: [answer] } },
  ].map((line, n) => {
    const gitBranch = branches[Math.min(n, branches.length - 1)];
    return JSON.stringify(gitBranch ? { ...line, gitBranch } : line);
  });
  const file = join(sessions, name);
  writeFileSync(file, lines.join("\n"));
  utimesSync(file, new Date(at(saved)), new Date(at(saved)));
  return file;
}

const sorted = (files: string[]) =>
  [...files].sort((a, b) => a.localeCompare(b));

test("a run's sessions are the ones its copies wrote while it lasted", () => {
  const { home, copies } = folders("during");
  const sessions = copy("build", copies, home);
  const during = written(sessions, "during.jsonl", {
    from: 10,
    to: 11,
    saved: 11,
  });
  written(sessions, "before.jsonl", { from: 0, to: 1, saved: 1 });
  const run: Run = { card: 7, started: at(9), ended: at(30), steps: [] };
  assert.deepEqual(sessionFolders(copies, home), [sessions]);
  assert.deepEqual(sessionsOf(run, [sessions], Date.parse(at(59))), [during]);
});

test("a run's sessions are the ones on its card's branch, not the card before it nor a card beside it", () => {
  const { home, copies } = folders("branches");
  const build = copy("build", copies, home);
  const beside = copy("build-2", copies, home);
  const mine = written(build, "mine.jsonl", {
    branches: ["factory/issue-7"],
    from: 10,
    to: 11,
    saved: 15,
  });
  written(build, "card-before.jsonl", {
    branches: ["factory/issue-6"],
    from: 6,
    to: 8,
    saved: 8,
  });
  written(beside, "card-beside.jsonl", {
    branches: ["factory/issue-9"],
    from: 12,
    to: 13,
    saved: 15,
  });
  const unnamed = written(build, "no-branch.jsonl", {
    from: 14,
    to: 15,
    saved: 15,
  });
  const run: Run = { card: 7, started: at(9), ended: at(30), steps: [] };
  assert.deepEqual(
    sorted(sessionsOf(run, [build, beside], Date.parse(at(59)))),
    sorted([mine, unnamed]),
  );
});

test("a run does not count the card before it: sessions that ended just before the run in the same copy, even one that later switched to this card's branch", () => {
  const { home, copies } = folders("replay");
  const build = copy("build", copies, home);
  // The card before: both end a minute before the run, so within the old room.
  written(build, "before-no-branch.jsonl", { from: 2, to: 7, saved: 8 });
  written(build, "before-switched.jsonl", {
    branches: ["factory/issue-6", "factory/issue-7"],
    from: 3,
    to: 8,
    saved: 8,
  });
  // One that began on the card before's branch but is saved after the run began.
  written(build, "before-still-saving.jsonl", {
    branches: ["factory/issue-6"],
    from: 5,
    to: 9,
    saved: 12,
  });
  const mine = written(build, "mine.jsonl", {
    branches: ["factory/issue-7"],
    from: 10,
    to: 11,
    saved: 11,
  });
  const run: Run = { card: 7, started: at(9), ended: at(30), steps: [] };
  assert.deepEqual(sessionsOf(run, [build], Date.parse(at(59))), [mine]);
});
