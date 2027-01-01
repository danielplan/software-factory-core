import assert from "node:assert/strict";
import { test } from "node:test";

import type { CardView, WorkView } from "../../server/src/api.ts";
import { BuildSigns } from "../../server/src/extensions/factory/builder/build-sign.ts";
import { statusComment } from "../../server/src/extensions/factory/builder/build-status.ts";
import { withBuilder } from "../../server/src/extensions/factory/builder/claim.ts";
import type { BoardCard } from "../../server/src/extensions/factory/builder/decide.ts";
import { markComment } from "../../server/src/extensions/factory/builder/protocol.ts";
import { factoryView } from "../../server/src/extensions/factory/factory-view.ts";
import {
  CLAUDE_UNREACHABLE,
  MERGE_GOES_FIRST,
} from "../../core/src/agents/activity.ts";
import { factoryViewSchema } from "../src/api/schemas/factory.ts";
import { chipOf } from "../src/extensions/factory/card-chip.ts";
import {
  boltWords,
  buildsHere,
  whereLine,
} from "../src/extensions/factory/card-where.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// Where a started card says it is, from the card's real comments through the
// server's view to the card, and which card is the one that moves.

const en = messagesIn("en");
const NOW = new Date("2026-12-12T15:00:00Z");
const at = "2026-12-12T14:55:00Z";

const say = (body: string) => ({
  author: "michele",
  body,
  at,
  where: "card" as const,
});
const started = (builder: string) =>
  say(markComment(withBuilder("Started.", builder), "started"));
const movedBack = say(markComment("Back to To do.", "moved-back"));
const status = (computer: string) =>
  statusComment({
    builder: "B",
    computer,
    step: "Checks",
    session: null,
    since: at,
    last: at,
  });

// The card as the page gets it: the thread as the board reads it, then the
// server's Factory view and the page's schema.
function served(
  stage: "todo" | "doing",
  thread: ReturnType<typeof say>[],
  computer?: string,
) {
  const board: BoardCard = {
    number: 7,
    title: "Invoices",
    url: "u",
    body: "",
    stage,
    closed: false,
    agreedInText: false,
    waitsFor: [],
    thread,
    statuses:
      computer === undefined
        ? []
        : [
            {
              builder: "B",
              computer,
              step: "Checks",
              session: null,
              since: at,
              last: at,
            },
          ],
    pullRequest: null,
    awaitsAnswer: false,
    labels: [],
    stuck: false,
  };
  const signs = new BuildSigns();
  signs.note([board]);
  const me = { builder: "A" };
  const card: CardView = {
    number: 7,
    title: "Invoices",
    stage,
    column: stage,
    url: "u",
    pullRequest: null,
    closed: false,
    asks: false,
    ...signs.reader(me, NOW)(7),
  };
  const view = factoryView(
    {
      cards: [card],
      builder: { on: true, working: null, also: [], hold: null },
    } as unknown as WorkView,
    {
      ideas: null,
      signals: null,
    },
  );
  const [shown] = factoryViewSchema
    .parse(view)
    .columns.flatMap((column) => column.cards);
  assert.ok(shown);
  return shown;
}

const words = (card: ReturnType<typeof served>, job: string | null = null) =>
  whereLine(card, buildsHere(card, job), en)?.words ?? null;

test("built here, with the builder on it: this computer, and it moves", () => {
  const card = served("doing", [started("A")]);
  assert.equal(words(card, "Running the tests"), "On this computer");
  assert.equal(buildsHere(card, "Running the tests"), true);
  assert.equal(buildsHere(card, ""), true);
});

test("built here with nobody on it: the same words, nothing moves", () => {
  const card = served("doing", [started("A")]);
  assert.equal(words(card), "On this computer");
  assert.equal(buildsHere(card, null), false);
  assert.equal(chipOf(card, false, en)?.tint, "blue");
});

test("held here while its job still ends: nothing moves", () => {
  const held = say(markComment("Paused.", "held"));
  const card = served("doing", [started("A"), held]);
  assert.equal(buildsHere(card, "Stopping"), false);
  assert.equal(words(card), "On this computer");
});

test("built elsewhere: the computer's name, a grey chip, nothing moves", () => {
  const card = served("doing", [started("B")], "fedora");
  assert.equal(words(card), "On fedora");
  assert.equal(buildsHere(card, null), false);
  assert.equal(chipOf(card, false, en)?.tint, "grey");
  assert.equal(whereLine(card, false, en)?.title, "fedora, michele");
});

test("built elsewhere with no name: another computer, the account on hover", () => {
  const card = served("doing", [started("B")]);
  assert.equal(words(card), "On another computer");
  assert.equal(whereLine(card, false, en)?.title, "michele");
});

test("back in To do: where it was last started", () => {
  const here = served("todo", [started("A"), movedBack]);
  assert.equal(words(here), "Started on this computer");
  const there = served("todo", [started("B"), movedBack], "fedora");
  assert.equal(words(there), "Started on fedora");
  const unnamed = served("todo", [started("B"), movedBack]);
  assert.equal(words(unnamed), "Started on another computer");
});

test("the last start counts: the claim of the last round", () => {
  const card = served("todo", [
    started("B"),
    movedBack,
    started("A"),
    movedBack,
  ]);
  assert.equal(words(card), "Started on this computer");
});

test("a card never started has no line", () => {
  assert.equal(words(served("todo", [say("Please build this.")])), null);
});

test("a card moved back while nothing reads To do keeps where it was", () => {
  const signs = new BuildSigns();
  const doing = {
    number: 7,
    stage: "doing",
    closed: false,
    thread: [started("A")],
  } as unknown as BoardCard;
  signs.note([doing]);
  signs.note([]);
  assert.equal(signs.reader({ builder: "A" }, NOW)(7).startedOn?.here, true);
});

test("in Building but never started: no line", () => {
  assert.equal(words(served("doing", [say("Please build this.")])), null);
});

test("built elsewhere and asking or given up: still that computer", () => {
  for (const note of ["question", "failed"] as const) {
    const after = say(markComment("Over to you.", note));
    const card = served("doing", [started("B"), after], "fedora");
    assert.equal(words(card), "On fedora", note);
  }
});

test("the status comment the name comes from is read", () => {
  assert.match(status("fedora"), /^Building on fedora/);
});

test("the line has its words in every language", () => {
  const card = served("doing", [started("B")], "fedora");
  for (const locale of LOCALES) {
    const m = messagesIn(locale);
    assert.match(whereLine(card, false, m)?.words ?? "", /fedora/);
    assert.notEqual(m("factory.where.gettingStarted"), "");
  }
});

test("Bolt says the newest line, and Claude out of reach in the page's words", () => {
  assert.equal(
    boltWords("Reading a.ts", "Getting started", en),
    "Reading a.ts",
  );
  assert.equal(boltWords(null, "Step: Build", en), "Step: Build");
  assert.equal(boltWords(undefined, "", en), "Getting started");
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    const said = boltWords(CLAUDE_UNREACHABLE, "Getting started", t);
    assert.equal(said, t("factory.where.unreachable"));
    assert.notEqual(said, "factory.where.unreachable");
  }
});

test("Bolt says in the page's words that a merge goes first", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    const said = boltWords(MERGE_GOES_FIRST, "Getting started", t);
    assert.equal(said, t("factory.where.mergeFirst"));
    assert.notEqual(said, "factory.where.mergeFirst");
  }
});
