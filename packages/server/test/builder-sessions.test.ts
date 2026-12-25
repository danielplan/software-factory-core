// Build's sessions in a row (sessions.ts): a card not finished goes on by
// itself, up to five, in the same conversation.

import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild, isNudge } from "./step-prompts.ts";
import { ownerQuestion } from "./factory-question.ts";

test("a builder that is not finished but not blocked goes on in the next session, without asking", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      9,
      {
        title: "Big",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  let session = 0;
  const builds: { id: string; resume: boolean; prompt: string }[] = [];
  const { claude } = pretendClaude((options) => {
    // The line's later steps (refactor, check, learnings) just pass.
    if (isNudge(options.prompt)) return "Still at it.\nSTATUS: continue";
    if (!isBuild(options.prompt) && !options.prompt.includes("## Go on: card"))
      return "Done.\nSTATUS: done";
    session++;
    builds.push({
      id: options.session?.id ?? "",
      resume: options.session?.resume ?? false,
      prompt: options.prompt,
    });
    writeFileSync(join(options.cwd, "app", "BIG.md"), String(session));
    return session < 5
      ? `Step ${String(session)} is built.\nSTATUS: continue`
      : "Everything is built and checked.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(9);
  assert.ok(card);
  const notes = card.comments.map((c) => readNote(c.body));
  assert.equal(session, 5);
  assert.equal(card.stage, "review");
  assert.equal(prs.made.length, 1);
  assert.equal(prs.made[0]?.draft, false);
  // Told after each unfinished session how far it is, never asked a question.
  assert.equal(notes.filter((n) => n === "progress").length, 4);
  assert.match(
    card.comments.map((c) => c.body).join("\n"),
    /Session 1 of 5 done/,
  );
  assert.match(
    card.comments.map((c) => c.body).join("\n"),
    /Session 4 of 5 done/,
  );
  assert.equal(notes.includes("blocked"), false);
  // The first session gets the whole prompt; each later one goes on in the
  // same conversation with a short message.
  const [first, ...later] = builds;
  assert.match(first?.prompt ?? "", /## The card: #9 [\s\S]*The plan\./);
  for (const one of later) {
    assert.equal(one.id, first?.id);
    assert.equal(one.resume, true);
    assert.match(
      one.prompt,
      /## Go on: card #9[\s\S]*factory\/runs\/issue-9\.md/,
    );
    assert.doesNotMatch(one.prompt, /The plan\./);
  }
  work.switch("build", false);
});

test("a builder still not finished after 5 sessions stops, keeps its work unpushed, and asks a person", async () => {
  const { copy, folder } = await project();
  const kept = new Map<number, Kept>([
    [
      12,
      {
        title: "Huge",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  let session = 0;
  const firsts: string[] = [];
  const { claude } = pretendClaude((options) => {
    if (isNudge(options.prompt)) return "Still at it.\nSTATUS: continue";
    firsts.push(options.prompt);
    session++;
    writeFileSync(join(options.cwd, "app", "HUGE.md"), String(session));
    return "More to do.\nSTATUS: continue";
  });
  const { work, prs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(12);
  assert.ok(card);
  assert.equal(session, 5);
  assert.equal(card.stage, "backlog");
  assert.equal(prs.made.length, 0);
  await assert.rejects(onOrigin(folder, "factory/issue-12"));
  assert.match(card.comments.at(-1)?.body ?? "", /is not pushed while/);
  assert.equal(readNote(card.comments.at(-1)?.body ?? ""), "out-of-sessions");
  assert.match(card.comments.at(-1)?.body ?? "", /5 sessions were not enough/);

  // Continue starts a new job: its first session gets the whole prompt again.
  card.stage = "todo";
  await work.refresh();
  await settled(work);
  assert.equal(session, 10);
  assert.match(firsts[5] ?? "", /## The card: #12 [\s\S]*The plan\./);
  assert.match(firsts[6] ?? "", /## Go on: card #12/);
  work.switch("build", false);
});

test("a builder that is blocked after an unfinished session stops the card at once", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      13,
      {
        title: "Blocked",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  let session = 0;
  const { claude } = pretendClaude((options) => {
    session++;
    writeFileSync(join(options.cwd, "app", "BLOCKED.md"), String(session));
    return session < 2
      ? "Step one built.\nSTATUS: continue"
      : ownerQuestion("Can you grant access to the test account?", true);
  });
  const { work } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(13);
  assert.ok(card);
  assert.equal(session, 2);
  assert.equal(readNote(card.comments.at(-1)?.body ?? ""), "blocked");
  work.switch("build", false);
});

test("a builder that says it is not finished but adds nothing twice in a row is stopped", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      11,
      {
        title: "Stuck",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  let session = 0;
  const { claude } = pretendClaude((options) => {
    if (isNudge(options.prompt)) return "Still at it.\nSTATUS: continue";
    session++;
    // Only the first session changes something.
    if (session === 1)
      writeFileSync(join(options.cwd, "app", "STUCK.md"), "one");
    return "More to do.\nSTATUS: continue";
  });
  const { work } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(11);
  assert.ok(card);
  // Session 1 adds a commit, 2 and 3 add none.
  assert.equal(session, 3);
  assert.equal(card.stage, "backlog");
  assert.equal(readNote(card.comments.at(-1)?.body ?? ""), "failed");
  assert.match(card.comments.at(-1)?.body ?? "", /added nothing/);
  work.switch("build", false);
});

// The commit a branch is at where the code lives (the test's origin);
// refused when it has no such branch.
function onOrigin(folder: string, branch: string): Promise<string> {
  return run("git", [
    "-C",
    join(folder, "origin.git"),
    "rev-parse",
    "--verify",
    branch,
  ]);
}
