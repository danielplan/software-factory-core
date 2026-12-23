import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  notProvenOf,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import { withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { ownerQuestion } from "./factory-question.ts";

// The check could not click the main flow through to the end (no device, the
// app will not open): the card is not stuck for that. It goes to Review
// marked as not proven, so Merge asks first, and never merges by itself.
test("a feature check that could not look sends the card to Review marked not proven", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      11,
      {
        title: "Untestable",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    if (options.prompt.includes("Your step: Check the feature"))
      return "Couldn't test: there is no device acme-emulator.\n\n## Detail\n\nMore.\nSTATUS: setup";
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "UNTESTED.md"), "x");
    return "Done.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, [true]);
  work.switch("build", true);
  await settled(work);
  assert.equal(prs.made.length, 1);
  assert.equal(kept.get(11)?.stage, "review");
  const said = kept.get(11)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(said), "review-ready");
  assert.match(notProvenOf(said).join(" "), /no device acme-emulator/);
});

// The owner answers a card stuck at the check: the walk goes on at the check
// (the builder's work is done), never at Implement, whose conversation would
// be told to look at the product in the browser again.
test("an answer to a card stuck at the feature check resumes at the check, not at Implement", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      12,
      {
        title: "Untestable",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  let answered = false;
  const { claude, prompts } = pretendClaude((options) => {
    if (options.prompt.includes("Your step: Check the feature"))
      return answered
        ? "Checked.\nSTATUS: done"
        : ownerQuestion("Which of the two should the servers show?");
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "UNTESTED.md"), "x");
    return "Done.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, [true]);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(12);
  assert.equal(readNote(card?.comments.at(-1)?.body ?? ""), "blocked");
  const built = () => prompts.filter((p) => p.includes("building card"));
  assert.equal(built().length, 1);
  // The owner answers; the card is in To do again.
  answered = true;
  if (card) {
    card.comments.push({
      author: "owner",
      body: "Try again, the servers are up now.",
      at: "2026-01-01T01:00:00Z",
      where: "card",
    });
    card.stage = "todo";
  }
  await settled(work);
  assert.equal(built().length, 1);
  assert.equal(
    prompts.filter((p) => p.includes("Your step: Check the feature")).length,
    2,
  );
});

test("a red check only the owner can fix becomes a question in the card", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      7,
      {
        title: "Key",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "KEY.md"), "x");
    return options.prompt.includes("make the checks pass")
      ? ownerQuestion(
          "Can you grant access to the payment provider's test account?",
          true,
        )
      : "Built.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, [false]);
  work.switch("build", true);
  await settled(work);
  assert.equal(prs.made.length, 0);
  assert.equal(kept.get(7)?.stage, "backlog");
  const said = kept.get(7)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(said), "blocked");
  assert.match(said, /payment provider's test account/);
});

// A step that ends without its finish is told to carry on, in its own
// conversation; one that never says how it ended stops the card.
async function silentCheck(answers: string[]) {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      13,
      {
        title: "Silent",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  const sessions: string[] = [];
  const { claude } = pretendClaude((options) => {
    const id = options.session?.id ?? "";
    if (options.prompt.includes("Check the feature") || sessions.includes(id)) {
      sessions.push(id);
      return answers.shift() ?? "Still looking.";
    }
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "SILENT.md"), "x");
    return "Done.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, [true]);
  work.switch("build", true);
  await settled(work);
  return { card: kept.get(13), sessions };
}

test("a check that ends without its finish carries on in the same conversation", async () => {
  const { card, sessions } = await silentCheck([
    "I'm going to try the page.",
    "Checked.\nSTATUS: done",
  ]);
  assert.equal(card?.stage, "review");
  assert.equal(sessions.length, 2);
  assert.equal(sessions[0], sessions[1]);
});

test("a check that never says how it ended stops the card, and says so", async () => {
  const { card, sessions } = await silentCheck([]);
  assert.equal(card?.stage, "backlog");
  assert.equal(sessions.length, 3);
  const said = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(said), "failed");
  assert.match(said, /ended without saying why/);
});
