import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { type Claude, run } from "@software-factory/core";

import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import {
  markComment,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import { mergedInto } from "../src/extensions/factory/builder/take-guards.ts";
import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { finishLike } from "./pretend-finish.ts";

// Which card the builder takes, and when: never one whose pull request is
// merged already, nor one the owner merged into another card, nor one
// whose job ended while the board was being read; and none at all once
// Claude's usage limit is reached.

const agreed = (title: string): Kept => ({
  title,
  stage: "todo",
  body: withPlan("Do it.", "Add a file."),
  comments: [],
});

const building = pretendClaude((options) => {
  if (options.prompt.includes("building card"))
    writeFileSync(join(options.cwd, "app", "NEW.md"), "New");
  return "Done.\nSTATUS: done";
});

test("a card whose pull request is merged already goes to Done instead of being built again", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[2, agreed("Merged before")]]);
  kept.get(2)?.comments.push({
    author: "me",
    body: markComment("Could not be merged: main moved on.", "merge-again"),
    at: now(),
    where: "card",
  });
  const { claude, prompts } = pretendClaude(() => "Done.\nSTATUS: done");
  const { work, prs } = setUp(kept, claude, copy, []);
  prs.made.push({
    number: 50,
    url: "https://github.com/o/r/pull/50",
    state: "MERGED",
    draft: false,
    branch: "factory/issue-2",
    body: "",
    thread: [],
  });
  work.switch("build", true);
  await settled(work);
  work.stop();

  assert.equal(kept.get(2)?.stage, "done");
  const last = kept.get(2)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "nothing-to-change");
  assert.match(last, /pull\/50 is merged into main already/);
  assert.equal(prompts.length, 0);
  assert.equal(prs.made.length, 1);
});

// A card built before whose work reached main through another branch.
async function builtAndMergedElsewhere(source: string, merge: boolean) {
  const git = (...args: string[]) => run("git", ["-C", source, ...args]);
  await git("checkout", "--quiet", "-b", "factory/issue-2");
  writeFileSync(join(source, "app", "WORK.md"), "Work");
  await git("add", ".");
  await git("commit", "--quiet", "-m", "The work of card 2");
  await git("push", "--quiet", "origin", "factory/issue-2");
  await git("checkout", "--quiet", "-b", "other", "main");
  if (merge) await git("merge", "--quiet", "--no-ff", "factory/issue-2");
  await git("checkout", "--quiet", "main");
  if (merge) await git("merge", "--quiet", "--no-ff", "other");
  await git("push", "--quiet", "origin", "main");
  await git("branch", "--quiet", "-D", "factory/issue-2");
}

async function takenAgain(merge: boolean) {
  const { copy, source } = await project();
  await builtAndMergedElsewhere(source, merge);
  const kept = new Map<number, Kept>([[2, agreed("Built before")]]);
  kept.get(2)?.comments.push({
    author: "me",
    body: markComment("The builder started on this card.", "started"),
    at: now(),
    where: "card",
  });
  const { claude, prompts } = pretendClaude((options) => {
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "NEW.md"), "New");
    return "Done.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  work.stop();
  return { card: kept.get(2) as Kept, prompts };
}

test("a card built before whose work is all on main goes to Done without a session", async () => {
  const { card, prompts } = await takenAgain(true);
  assert.equal(prompts.length, 0);
  assert.equal(card.stage, "done");
  const last = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "nothing-to-change");
  assert.match(last, /is on main already/);
});

test("a card built before whose work is not on main is built again", async () => {
  const { card, prompts } = await takenAgain(false);
  assert.ok(prompts.length > 0);
  assert.equal(card.stage, "review");
});

test("asked for a change after its merge, the card is built again", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[3, agreed("Change it")]]);
  kept.get(3)?.comments.push(
    {
      author: "me",
      body: markComment("Merged.", "merged"),
      at: now(),
      where: "card",
    },
    { author: "owner", body: "Make it blue too.", at: now(), where: "card" },
  );
  const { work, prs } = setUp(kept, building.claude, copy, []);
  prs.made.push({
    number: 51,
    url: "https://github.com/o/r/pull/51",
    state: "MERGED",
    draft: false,
    branch: "factory/issue-3",
    body: "",
    thread: [],
  });
  work.switch("build", true);
  await settled(work);
  work.stop();

  // Built again, with a pull request of its own.
  assert.equal(prs.made.length, 2);
  assert.equal(prs.made[1]?.branch, "factory/issue-3");
});

test("a card the owner's last words merged into another is not taken: it waits in Backlog, asking", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[4, agreed("Folded away")]]);
  kept.get(4)?.comments.push({
    author: "owner",
    body: "Merged into #9, build it there.",
    at: now(),
    where: "card",
  });
  const { claude, prompts } = pretendClaude(() => "Done.\nSTATUS: done");
  const { work } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  work.stop();

  assert.equal(kept.get(4)?.stage, "backlog");
  assert.ok(kept.get(4)?.labels?.includes(STUCK_LABEL));
  const last = kept.get(4)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "blocked");
  assert.match(last, /merged into #9/);
  assert.equal(prompts.length, 0);
});

test("the words that say a card was merged into another", () => {
  assert.equal(mergedInto("Merged into #12.", 4), 12);
  assert.equal(mergedInto("I folded this into #7 yesterday", 4), 7);
  assert.equal(mergedInto("Duplicate of #30", 4), 30);
  assert.equal(mergedInto("superseded by issue #31", 4), 31);
  assert.equal(mergedInto("Merged into #4", 4), null);
  assert.equal(mergedInto("Once #12 is merged, do this.", 4), null);
  assert.equal(mergedInto("Make it blue.", 4), null);
});

test("a job that ends while the board is read is not taken again on that reading's word", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[5, agreed("Once")]]);
  let release: () => void = () => undefined;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  let turns = 0;
  const claude: Claude = {
    run: async (options) => {
      turns++;
      if (turns === 1) await gate;
      if (options.prompt.includes("building card"))
        writeFileSync(join(options.cwd, "app", "ONCE.md"), "Once");
      await finishLike(options, "Done.\nSTATUS: done");
      return { ok: true, text: "Done.\nSTATUS: done" };
    },
  };
  const { work, board, runs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  while (turns === 0) await new Promise((done) => setTimeout(done, 10));

  // A reading starts while the card is built, and reads it as it is now
  // (In progress, started); its answer comes only after the job ended.
  const show = board.cards.show;
  let ended: () => void = () => undefined;
  const jobEnded = new Promise<void>((done) => {
    ended = done;
  });
  board.cards.show = async (number, listed) => {
    const read = await show(number, listed);
    const then = [...read.comments];
    await jobEnded;
    return { ...read, comments: then };
  };
  const reading = work.refresh();
  await new Promise((done) => setTimeout(done, 50));
  release();
  while (work.view().builder.working)
    await new Promise((done) => setTimeout(done, 10));
  ended();
  await reading;
  board.cards.show = show;
  await settled(work);
  work.stop();

  assert.equal(kept.get(5)?.stage, "review");
  assert.equal(readRuns(runs).filter((one) => one.card === 5).length, 1);
});

test("Claude's usage limit stops every card at once: none starts while the paused note is written", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[7, agreed("Late")]]);
  let tries = 0;
  const claude: Claude = {
    run: () => {
      tries++;
      return Promise.resolve({
        ok: false,
        text: "",
        error: "You've hit your 5-hour limit · resets 11:30pm",
      });
    },
  };
  const { work, board } = setUp(kept, claude, copy, [], 2);
  const comment = board.cards.comment;
  board.cards.comment = async (number, text) => {
    // Another card arrives, and the board is read, while the note goes.
    if (readNote(text) === "paused" && !kept.has(8)) {
      kept.set(8, agreed("Next"));
      await work.refresh();
    }
    await comment(number, text);
  };
  work.switch("build", true);
  await settled(work);
  work.stop();

  assert.equal(tries, 1);
  assert.equal(kept.get(8)?.stage, "todo");
  assert.equal(kept.get(8)?.comments.length, 0);
});
