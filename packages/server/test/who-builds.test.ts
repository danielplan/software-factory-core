import assert from "node:assert/strict";
import { test } from "node:test";

import type { Message } from "../src/code-host.ts";
import { withBuilder } from "../src/extensions/factory/builder/claim.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import {
  SeenBuilders,
  whoBuilds,
} from "../src/extensions/factory/builder/who-builds.ts";
import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import { factoryView } from "../src/extensions/factory/factory-view.ts";

// Several factories build from one board (the owner's computer and a
// teammate's): a card in Building says whose factory has it, from the
// start that took it, not from its assignees (which kept earlier ones).

const said = (author: string, body: string): Message => ({
  author,
  body,
  at: "2026-12-11T09:00:00Z",
  where: "card",
});
const start = (author: string, factory: string) =>
  said(
    author,
    markComment(
      withBuilder("The builder started on this card.", factory),
      "started",
    ),
  );
const ready = (author: string) =>
  said(author, markComment("Checks passed.", "review-ready"));

test("a card in In progress names the account whose factory started it in this round", () => {
  const doing = (thread: Message[]) => ({ stage: "doing" as const, thread });
  assert.deepEqual(whoBuilds(doing([start("mate", "f-2")]), "f-1"), {
    who: "mate",
    here: false,
  });
  assert.deepEqual(whoBuilds(doing([start("owner", "f-1")]), "f-1"), {
    who: "owner",
    here: true,
  });
  // An earlier round's factory let go; the new start is who has it now.
  assert.deepEqual(
    whoBuilds(
      doing([start("owner", "f-1"), ready("owner"), start("mate", "f-2")]),
      "f-1",
    ),
    { who: "mate", here: false },
  );
  assert.equal(whoBuilds(doing([]), "f-1"), null);
  assert.equal(
    whoBuilds({ stage: "review", thread: [start("mate", "f-2")] }, "f-1"),
    null,
  );
});

test("the Factory board shows who builds a card only while it is building", () => {
  const card = (number: number, stage: "doing" | "review") => ({
    number,
    title: `Card ${String(number)}`,
    stage,
    column: stage === "doing" ? "In progress" : "Review",
    url: "",
    pullRequest: null,
    closed: false,
    asks: false,
    builtBy: { who: "mate", here: false },
  });
  const view = factoryView(
    {
      cards: [card(1, "doing"), card(2, "review")],
      problem: null,
      read: null,
      asking: [],
      stuck: [],
      builder: {
        on: true,
        working: null,
        also: [],
        activity: null,
        steps: [],
        problem: null,
      },
      coach: { on: false, working: null, also: [], steps: [] },
    },
    { ideas: null, signals: null },
  );
  const shown = view.columns
    .flatMap((column) => column.cards)
    .toSorted((a, b) => a.number - b.number)
    .map((one) => [one.number, one.builtBy?.who ?? null]);
  assert.deepEqual(shown, [
    [1, "mate"],
    [2, null],
  ]);
});

// GitHub's assignees kept every factory that ever built a card (Coval #522
// named two accounts): a factory takes its own off once its build let go.
test("a card this factory built that left In progress has its account taken off", async () => {
  const unassigned: number[] = [];
  const factory = {
    builder: "f-1",
    cards: {
      unassign: (number: number) => {
        unassigned.push(number);
        return Promise.resolve();
      },
    },
  };
  const card = (number: number, stage: string, thread: Message[]) =>
    ({ number, stage, thread }) as unknown as BoardCard;
  const seen = new SeenBuilders();
  seen.note(
    [
      card(1, "doing", [start("owner", "f-1")]),
      card(2, "doing", [start("mate", "f-2")]),
    ],
    factory,
  );
  assert.deepEqual(seen.of(1).builtBy, { who: "owner", here: true });
  seen.note(
    [
      card(1, "review", [start("owner", "f-1"), ready("owner")]),
      card(2, "review", [start("mate", "f-2"), ready("mate")]),
    ],
    factory,
  );
  await Promise.resolve();
  assert.deepEqual(unassigned, [1]);
  assert.equal(seen.of(1).builtBy, null);
});

test("Done shows the newest cards first; Review keeps the board's order", () => {
  const card = (number: number, stage: "done" | "review") => ({
    number,
    title: `Card ${String(number)}`,
    stage,
    column: stage,
    url: "",
    pullRequest: null,
    closed: stage === "done",
    asks: false,
    builtBy: null,
  });
  const view = factoryView(
    {
      cards: [
        card(3, "done"),
        card(9, "done"),
        card(5, "done"),
        card(4, "review"),
        card(8, "review"),
      ],
      problem: null,
      read: null,
      asking: [],
      stuck: [],
      builder: {
        on: true,
        working: null,
        also: [],
        activity: null,
        steps: [],
        problem: null,
      },
      coach: { on: false, working: null, also: [], steps: [] },
    },
    { ideas: null, signals: null },
  );
  const shown = Object.fromEntries(
    view.columns.map((one) => [one.id, one.cards.map((c) => c.number)]),
  );
  assert.deepEqual(shown.done, [9, 5, 3]);
  assert.deepEqual(shown.review, [4, 8]);
});
