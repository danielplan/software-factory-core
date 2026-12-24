import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import {
  markComment,
  ownerAsk,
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

// The build line's check of main, between Sync and Implement: a card whose
// problem a card merged on main since already fixed is not built.

const CHECK = "Your step: Check if main fixes it";

const agreed = (title: string): Kept => ({
  title,
  stage: "todo",
  body: withPlan("Do it.", "Add a file."),
  comments: [],
});

// A pull request merged on main after the card was made.
async function mergedOnMain(source: string) {
  const git = (...args: string[]) => run("git", ["-C", source, ...args]);
  writeFileSync(join(source, "app", "FIX.md"), "Fixed");
  await git("add", ".");
  await git(
    "commit",
    "--quiet",
    "-m",
    "Merge pull request #50 from o/factory/issue-30",
    "-m",
    "Fix the chip",
  );
  await git("push", "--quiet", "origin", "main");
}

function claudeSaying(check: string) {
  return pretendClaude((options) => {
    if (options.prompt.includes(CHECK)) return check;
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "NEW.md"), "New");
    return "Done.\nSTATUS: done";
  });
}

async function build(
  merged: boolean,
  check: string,
  more: (card: Kept) => void = () => undefined,
) {
  const { copy, source } = await project();
  if (merged) await mergedOnMain(source);
  const kept = new Map<number, Kept>([[2, agreed("Chip shows nothing")]]);
  more(kept.get(2) as Kept);
  const { claude, prompts } = claudeSaying(check);
  const { work, prs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  work.stop();
  return { card: kept.get(2) as Kept, prompts, prs };
}

const built = (prompts: string[]) =>
  prompts.some((p) => p.includes("building card"));
const looked = (prompts: string[]) => prompts.some((p) => p.includes(CHECK));

test("nothing merged on main since the card was made: no look, Implement starts", async () => {
  const { card, prompts, prs } = await build(false, "Done.\nSTATUS: done");
  assert.equal(looked(prompts), false);
  assert.equal(built(prompts), true);
  assert.equal(prs.made.length, 1);
  assert.equal(card.stage, "review");
});

test("a card merged on main fixed it: the card stops, naming it, and stays open for the team", async () => {
  const { card, prompts, prs } = await build(
    true,
    "#30 made the chip show the step, which is this card's failure.\nSTATUS: already-fixed",
  );
  assert.equal(looked(prompts), true);
  assert.equal(built(prompts), false);
  assert.equal(prs.made.length, 0);
  assert.equal(card.stage, "backlog");
  assert.ok(card.labels?.includes(STUCK_LABEL));
  const last = card.comments.at(-1)?.body ?? "";
  // A question to the team, shown whole in the Stuck box.
  assert.equal(readNote(last), "question");
  const asked = ownerAsk(last)?.question ?? "";
  assert.match(asked, /#30 made the chip show/);
  assert.match(asked, /close this one\.$/);
  assert.match(last, /#30/);
  assert.match(last, /move it to \*\*To do\*\*/);
});

test("merged cards that do not cover it: the look finds nothing and Implement starts", async () => {
  const { card, prompts, prs } = await build(
    true,
    "Nothing there touches it.\nSTATUS: done",
  );
  assert.equal(looked(prompts), true);
  assert.equal(built(prompts), true);
  assert.equal(prs.made.length, 1);
  assert.equal(card.stage, "review");
});

test("the look is given the card's failure and what merged since", async () => {
  const { prompts } = await build(true, "Done.\nSTATUS: done");
  const prompt = prompts.find((p) => p.includes(CHECK)) ?? "";
  assert.match(prompt, /check-main/);
  assert.match(prompt, /#30: Fix the chip \(pull request #50/);
  assert.match(prompt, /`already_fixed`/);
});

const startedBefore = (c: Kept) =>
  c.comments.push({
    author: "me",
    body: markComment("The builder started on this card.", "started"),
    at: now(),
    where: "card",
  });

test("a card taken again gets the look too: a later change may have fixed it", async () => {
  const { card, prompts } = await build(
    true,
    "#30 fixed it.\nSTATUS: already-fixed",
    startedBefore,
  );
  assert.equal(looked(prompts), true);
  assert.equal(built(prompts), false);
  assert.equal(card.stage, "backlog");
});

test("an interrupted build goes straight on, without the look", async () => {
  const { prompts } = await build(true, "x\nSTATUS: already-fixed", (c) => {
    startedBefore(c);
    c.stage = "doing";
  });
  assert.equal(looked(prompts), false);
  assert.equal(built(prompts), true);
});
