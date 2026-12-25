import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { waitingPause } from "../src/extensions/factory/builder/decide.ts";
import { SharedWait } from "../src/extensions/factory/builder/usage-limit.ts";
import { pauseShown } from "../src/extensions/factory/factory-card.ts";
import { toolsPause } from "../src/extensions/factory/builder/tools-pause.ts";
import {
  markComment,
  pausedComment,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import { isBuild } from "./step-prompts.ts";

// git or Claude Code that cannot be run: the card waits, keeps its work,
// says what to do, and carries on by itself once it is fixed.

const agreed = (title: string, stage: Kept["stage"] = "todo"): Kept => ({
  title,
  stage,
  body: withPlan("Do it.", "Add a file."),
  comments: [],
});

const lastWords = (kept: Map<number, Kept>) =>
  kept.get(2)?.comments.at(-1)?.body ?? "";

// What the pause is on the card, and that the card is not stuck.
function waits(kept: Map<number, Kept>) {
  const card = kept.get(2);
  assert.ok(card);
  assert.equal(readNote(lastWords(kept)), "paused");
  assert.ok(
    waitingPause(card.comments, new Date(0))?.reason === "tool-missing",
  );
  assert.ok(!card.labels?.includes(STUCK_LABEL));
}

// The next job, `hours` later, once the pause is over: the jobs and the
// board read the same clock.
function later(hours: number) {
  const now = () => new Date(Date.now() + hours * 60 * 60_000);
  return [{ now }, { now }] as const;
}

test("Claude Code that cannot be run: the card waits in To do, untaken, and is built once it runs", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[2, agreed("Needs Claude")]]);
  const { claude, prompts } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "NEW.md"), "New");
    return "Done.\nSTATUS: done";
  });
  let missing: string | null = "claude was not found";
  claude.problem = () => Promise.resolve(missing);
  const { work } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await work.refresh();
  await settled(work);
  waits(kept);
  assert.equal(kept.get(2)?.stage, "todo");
  assert.match(lastWords(kept), /Install Claude Code/);
  assert.equal(prompts.length, 0);

  // Still missing: nothing new is written.
  const said = kept.get(2)?.comments.length;
  const second = setUp(kept, claude, copy, [], 1, ...later(1));
  second.work.switch("build", true);
  await second.work.refresh();
  await settled(second.work);
  assert.equal(kept.get(2)?.comments.length, said);
  // The note's time is moved on, so the page keeps saying why.
  const stillWaits = waitingPause(
    kept.get(2)?.comments ?? [],
    new Date(Date.now() + 60 * 60_000),
  );
  assert.equal(stillWaits?.reason, "tool-missing");

  missing = null;
  const third = setUp(kept, claude, copy, [], 1, ...later(2));
  third.work.switch("build", true);
  await third.work.refresh();
  await settled(third.work);
  assert.equal(third.prs.made.length, 1);
});

// A git that fails as Apple's does before its licence is accepted, while
// `broken` exists.
async function breakableGit() {
  const folder = mkdtempSync(join(tmpdir(), "git-shim-"));
  const real = (await run("sh", ["-c", "command -v git"])).trim();
  const broken = join(folder, "broken");
  writeFileSync(
    join(folder, "git"),
    `#!/bin/sh\nif [ -e '${broken}' ]; then echo 'You have not agreed to the Xcode license agreements. Please run sudo xcodebuild -license.' >&2; exit 69; fi\nexec '${real}' "$@"\n`,
  );
  chmodSync(join(folder, "git"), 0o755);
  const path = process.env.PATH ?? "";
  process.env.PATH = `${folder}${delimiter}${path}`;
  return {
    break: () => {
      writeFileSync(broken, "");
    },
    fix: () => {
      rmSync(broken, { force: true });
    },
    restore: () => {
      process.env.PATH = path;
      rmSync(folder, { recursive: true, force: true });
    },
  };
}

test(
  "git that stops running during Implement: the card waits, keeps the work, and commits it once git is back",
  { skip: process.platform === "win32" },
  async () => {
    const git = await breakableGit();
    try {
      const { copy, folder } = await project();
      const kept = new Map<number, Kept>([[2, agreed("Git breaks")]]);
      let breaks = true;
      const { claude } = pretendClaude((options) => {
        if (breaks && isBuild(options.prompt)) {
          writeFileSync(join(options.cwd, "app", "NEW.md"), "New");
          git.break();
        }
        return "Done.\nSTATUS: done";
      });
      const first = setUp(kept, claude, copy, []);
      first.work.switch("build", true);
      await first.work.refresh();
      await settled(first.work);
      waits(kept);
      assert.equal(kept.get(2)?.stage, "doing");
      assert.match(lastWords(kept), /xcodebuild -license accept/);

      breaks = false;
      git.fix();
      const second = setUp(kept, claude, copy, [], 1, ...later(1));
      second.work.switch("build", true);
      await second.work.refresh();
      await settled(second.work);
      assert.equal(second.prs.made.length, 1);
      const files = await run("git", [
        "-C",
        join(folder, "origin.git"),
        "show",
        "--name-only",
        "--format=",
        "-r",
        "factory/issue-2",
        "--",
        "app",
      ]);
      const tree = await run("git", [
        "-C",
        join(folder, "origin.git"),
        "ls-tree",
        "-r",
        "--name-only",
        "factory/issue-2",
      ]);
      assert.match(`${files}\n${tree}`, /app\/NEW\.md/);
    } finally {
      git.restore();
    }
  },
);

test("a card whose branch is opened by hand after it is taken goes to Backlog, saying where and how to free it", async () => {
  const { copy, source } = await project();
  const kept = new Map<number, Kept>([
    [2, agreed("Opened meanwhile", "doing")],
  ]);
  kept.get(2)?.comments.push({
    author: "me",
    body: markComment("The builder started on this card.", "started"),
    at: now(),
    where: "card",
  });
  const { claude, prompts } = pretendClaude(() => "Done.\nSTATUS: done");
  const gitHere = (...args: string[]) => run("git", ["-C", source, ...args]);
  // Opened between taking the card and bringing main in: the take step's own
  // look finds nothing.
  let looked = false;
  const { work } = setUp(
    kept,
    claude,
    async (name) => {
      const made = await copy(name);
      const real = made.heldElsewhere.bind(made);
      made.heldElsewhere = async (branch) => {
        if (!looked) {
          looked = true;
          await gitHere("checkout", "--quiet", "-b", branch);
          return null;
        }
        return await real(branch);
      };
      return made;
    },
    [],
  );
  work.switch("build", true);
  await work.refresh();
  await settled(work);
  assert.equal(kept.get(2)?.stage, "backlog");
  assert.ok(kept.get(2)?.labels?.includes(STUCK_LABEL));
  assert.equal(readNote(lastWords(kept)), "by-hand");
  assert.match(lastWords(kept), /git switch/);
  assert.ok(lastWords(kept).includes(source));
  assert.equal(prompts.length, 0);
});

test("a wait is written again when what is missing changes, even back to an earlier one", () => {
  const pauseFor = (program: string, thread: { body: string }[]) =>
    toolsPause({ program, said: "gone", fix: "Fix it." }, new Date(0), thread);
  const first = { body: pauseFor("git", []).comment() };
  const second = { body: pauseFor("claude", [first]).comment() };
  assert.equal(pauseFor("claude", [first, second]).quiet, true);
  assert.equal(pauseFor("git", [first, second]).quiet, false);
});

test("a card waiting in To do tells the opened card why, like a building one", () => {
  const until = new Date(Date.now() + 60_000);
  const comments = [
    {
      author: "me",
      body: pausedComment("Waiting.", until, "tool-missing"),
      at: now(),
      where: "card" as const,
    },
  ];
  for (const stage of ["todo", "doing"] as const)
    assert.equal(pauseShown({ stage }, comments)?.reason, "tool-missing");
  assert.equal(pauseShown({ stage: "review" }, comments), null);
});

test("the board is read again the moment a shared wait ends, not at its next timed reading", async () => {
  let read = 0;
  const wait = new SharedWait();
  const set = (ms: number) => {
    wait.set({ until: new Date(Date.now() + ms), why: "w" }, () => {
      read += 1;
    });
  };
  set(10);
  await new Promise((done) => setTimeout(done, 60));
  assert.equal(read, 1);
  // Ended at once by the owner (Carry on now), or over already: no reading.
  set(10);
  wait.clear();
  set(-10);
  await new Promise((done) => setTimeout(done, 60));
  assert.equal(read, 1);
});
