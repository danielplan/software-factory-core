import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { branchOf, withPlan } from "../src/cards/cards.ts";
import { stepMessage } from "../src/extensions/factory/builder/step-message.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import { snapshotOf } from "../src/extensions/factory/builder/snapshot.ts";
import {
  type Kept,
  pretendBoard,
  pretendPullRequests,
} from "./builder-stage.ts";

// A card built once and asked for a change: back in To do, the owner's words
// on the pull request. The build run's prompt holds them.
async function promptFor(state: "OPEN" | "CLOSED", where: "card" | "pull") {
  const comments: Kept["comments"] = [
    {
      author: "factory",
      body: markComment("Built, all checks pass.", "review-ready"),
      at: "2026-01-01T00:00:01Z",
      where: "card",
    },
  ];
  const thread: Kept["comments"] = [];
  (where === "card" ? comments : thread).push({
    author: "owner",
    body: "Please rename the greeting",
    at: "2026-01-01T00:00:02Z",
    where: where === "card" ? "card" : "pull request",
  });
  const kept = new Map<number, Kept>([
    [
      7,
      { title: "A greeting", stage: "todo", body: withPlan("", "x"), comments },
    ],
  ]);
  const board = pretendBoard(kept);
  const prs = pretendPullRequests();
  prs.made.push({
    number: 70,
    url: "https://github.com/o/r/pull/70",
    state,
    draft: false,
    branch: branchOf(7),
    body: "",
    thread,
  });
  const cards = await board.cards.list();
  const [card] = await snapshotOf(
    cards,
    { cards: board.cards, pullRequests: prs.pullRequests },
    new Set(),
  );
  assert.ok(card);
  const copy = mkdtempSync(join(tmpdir(), "change-"));
  return {
    card,
    prompt: stepMessage({
      step: "build",
      card,
      copy,
      available: { kits: [], extensions: [] },
    }),
  };
}

test("a change asked for on the pull request is in the build run's prompt", async () => {
  const { card, prompt } = await promptFor("OPEN", "pull");
  assert.equal(card.pullRequest?.number, 70);
  assert.match(prompt, /asked for a change/);
  assert.match(
    prompt,
    /### The factory \(you, earlier\), [^\n]*\n\nBuilt, all checks pass\.[\s\S]*### The owner on the pull request, [^\n]*\n\nPlease rename the greeting/,
  );
});

test("a change asked for on the card is still in the prompt", async () => {
  const { prompt } = await promptFor("OPEN", "card");
  assert.match(prompt, /### The owner, [^\n]*\n\nPlease rename the greeting/);
});

test("a pull request that is not open adds nothing to a card in To do", async () => {
  const { card, prompt } = await promptFor("CLOSED", "pull");
  assert.equal(card.pullRequest, null);
  assert.doesNotMatch(prompt, /Please rename the greeting/);
});
