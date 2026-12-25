import assert from "node:assert/strict";
import { test } from "node:test";

import { issueWords } from "../src/extensions/signals/backlog.ts";
import { plugsOf } from "./plugs.ts";
import { boardOf, card, cardsOf, store, syncOf } from "./backlog-board.ts";

// The board's Backlog in Signals: each open issue there is a signal once,
// kept in step with the board.

test("an issue says its title, then its text without the hidden marks", () => {
  assert.equal(
    issueWords("Gloves", "Add gloves.\n<!-- factory:kobble signal=S-0001 -->"),
    "Gloves\n\nAdd gloves.",
  );
  assert.equal(issueWords("Gloves", " "), "Gloves");
  assert.match(issueWords("Gloves", "x".repeat(3000)), /…$/);
});

test("the Backlog's issues become signals once; stuck cards, finished work and explored issues are not", async () => {
  const records = store();
  const { work } = boardOf([
    card(7, { type: "bug" }),
    card(8, { stage: null, column: "" }),
    card(9, { stuck: true }),
    card(10, { unfinished: true }),
    card(11, { stage: "todo", column: "To do" }),
    card(12, { closed: true }),
    card(13, { type: "feature" }),
    card(14),
  ]);
  const ideas = plugsOf(records).ideas;
  // An exploration of #14 started already: it is not an idea to sort.
  ideas.take({ title: "Fourteen", idea: "Explore it", issue: 14 });
  const { cards, calls } = cardsOf({ 7: "It breaks.\n\nOn Tuesday." });
  const { sync, changes } = syncOf(records, work, cards, ideas);
  await sync.run();
  const signals = records.all("signals");
  assert.deepEqual(
    signals.map((one) => [one.issue?.number, one.source, one.type, one.status]),
    [
      [7, "backlog", "bug", "new"],
      [8, "backlog", "idea", "new"],
      [13, "backlog", "request", "new"],
    ],
  );
  const bug = signals[0];
  assert.ok(bug);
  assert.equal(bug.text, "Issue 7\n\nIt breaks.\n\nOn Tuesday.");
  assert.equal(bug.sourceId, "#7");
  assert.equal(bug.issue?.url, "https://example.com/issues/7");
  assert.equal(bug.at, "2026-12-01T10:00:00.000Z");
  assert.equal(changes(), 1);
  // Again: nothing is read, nothing changes.
  await sync.run();
  assert.deepEqual(calls.shown, [7, 8, 13]);
  assert.equal(records.all("signals").length, 3);
  assert.equal(changes(), 1);
});

test("an issue that leaves the Backlog another way takes its signal with it", async () => {
  const records = store();
  const { board, work } = boardOf([card(7), card(8), card(9), card(10)]);
  const { cards } = cardsOf({}, true, new Set([8]));
  const { sync } = syncOf(records, work, cards);
  await sync.run();
  assert.equal(records.all("signals").length, 4);
  board.cards = [
    card(7, { stage: "todo", column: "To do" }),
    card(8, { closed: true }),
    // #9 is stuck now: not an idea, so no signal for it either.
    card(9, { stuck: true }),
  ];
  await sync.run();
  const now = new Map(
    records.all("signals").map((one) => [one.issue?.number, one] as const),
  );
  assert.deepEqual(
    [7, 8, 9, 10].map((n) => [now.get(n)?.status, now.get(n)?.to]),
    [
      ["fixed", "#7"],
      ["dismissed", null],
      ["fixed", "#9"],
      // The board does not list #10 now: left as it is.
      ["new", null],
    ],
  );
  // A board that could not be read changes nothing.
  board.cards = [];
  board.problem = "GitHub did not answer.";
  await sync.run();
  assert.equal(records.get("signals", now.get(10)?.id ?? "")?.status, "new");
});

test("an issue is never 'already' fixed in itself", async () => {
  const records = store();
  const plugs = plugsOf(records);
  plugs.signals.report([
    {
      type: "bug",
      source: "app",
      sourceId: null,
      customer: null,
      persona: null,
      at: "2026-12-01T10:00:00Z",
      text: "The basket forgets the gloves",
      status: "fixed",
      to: "#7",
    },
  ]);
  const { work } = boardOf([
    card(7, { title: "The basket forgets the gloves" }),
  ]);
  const { cards } = cardsOf();
  await syncOf(records, work, cards, plugs.ideas).sync.run();
  const [, issue] = records.all("signals");
  assert.equal(issue?.already, null);
});
