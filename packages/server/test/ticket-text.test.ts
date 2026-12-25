// What a ticket says on the board: Sieve's own words, how often it was heard
// and from where, never what people said.

import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleSignal } from "@software-factory/core";

import {
  groupLabel,
  repeats,
  TICKET_MARK,
  ticketOf,
} from "../src/extensions/signals/ticket-text.ts";

const signal = (more: Partial<KobbleSignal>): KobbleSignal => ({
  id: "S-0001",
  type: "bug",
  source: "interview",
  sourceId: null,
  customer: null,
  persona: null,
  at: "2026-12-16T10:00:00Z",
  text: "I press go and then I make coffee because the checks take forever",
  status: "new",
  to: null,
  already: null,
  ...more,
});

const thing = {
  title: "The checks take too long",
  about: "They run for a long time.",
  detail: "The checks should be quick. Today they run for a long time.",
  topic: "Checking",
};

test("a ticket holds Sieve's words, the count and the sources, and its mark", () => {
  const written = ticketOf(thing, [
    signal({}),
    signal({ id: "S-0002", source: "errors", text: "Timeout" }),
  ]);
  assert.equal(written?.title, thing.title);
  assert.match(written?.body ?? "", /The checks should be quick/);
  assert.match(written?.body ?? "", /Heard 2 times: an interview, errors\./);
  assert.ok(written?.body.includes(TICKET_MARK));
  assert.doesNotMatch(written?.body ?? "", /coffee/);
  assert.equal(written?.group, "group: Checking");
});

test("a text that repeats what somebody said is left out; a title that does keeps the ticket here", () => {
  const said = signal({});
  const quoted = ticketOf(
    {
      ...thing,
      detail: "They said: I press go and then I make coffee. Too slow.",
    },
    [said],
  );
  assert.match(quoted?.body ?? "", /They run for a long time\./);
  assert.doesNotMatch(quoted?.body ?? "", /coffee/);
  assert.equal(
    ticketOf({ ...thing, title: "I press go and then I make coffee" }, [said]),
    null,
  );
});

test("a customer's id counts as theirs; a public issue's own words do not", () => {
  const app = signal({ source: "app", customer: "c-2841", text: "Broken" });
  assert.equal(repeats("Seen by c-2841.", [app]), true);
  const issue = signal({
    source: "backlog",
    text: "The basket is empty when I come back to pay",
  });
  assert.equal(repeats("The basket is empty when I come back", [issue]), false);
  const found = signal({ source: "test", text: issue.text });
  assert.equal(repeats(issue.text, [found]), false);
  const short = signal({
    source: "app",
    text: "The Pay button does nothing on my old tablet.",
  });
  assert.equal(
    repeats("The Pay button does nothing on an old tablet", [short]),
    false,
  );
});

test("issues the signals came from are listed below", () => {
  const written = ticketOf(thing, [
    signal({
      source: "backlog",
      text: "Slow",
      issue: { number: 7, title: "Slow", url: "u" },
    }),
  ]);
  assert.match(written?.body ?? "", /From: #7/);
});

test("a group's label stays within the tracker's length", () => {
  assert.equal(groupLabel("Checking"), "group: Checking");
  assert.ok(groupLabel("x".repeat(80)).length <= 50);
});
