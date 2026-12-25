// Sieve's things on the board: one issue each, one write per change, never
// over what a person wrote, and nothing lost or made twice when the board
// does not answer. A pretend board.

import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import type { CardView } from "../src/api.ts";
import type { Cards } from "../src/cards/cards.ts";
import { editTicket } from "../src/extensions/signals/arrange.ts";
import { handOffGroups } from "../src/extensions/signals/hand-off.ts";
import { TICKET_MARK } from "../src/extensions/signals/ticket-text.ts";
import { Tickets, WAITING } from "../src/extensions/signals/tickets.ts";
import { boardOf, card, cardsOf, store, syncOf } from "./backlog-board.ts";

type Issue = {
  title: string;
  body: string;
  labels: string[];
  stage?: string | null;
  closed?: boolean;
};

function board() {
  const issues = new Map<number, Issue>();
  const writes: string[] = [];
  let down = "off" as "off" | "labels" | "all";
  const refuse = (what: "labels" | "all") => {
    if (down === "all" || down === what) throw new Error("No answer.");
  };
  const cards = {
    create: (
      title: string,
      body: string,
      _stage: string,
      made?: (issue: { number: number; url: string }) => void,
    ) => {
      refuse("all");
      const number = 100 + issues.size;
      issues.set(number, { title, body, labels: [] });
      writes.push(`create ${String(number)}`);
      const issue = { number, url: `u/${String(number)}` };
      made?.(issue);
      return Promise.resolve(issue);
    },
    bring: () => Promise.resolve({ url: "" }),
    move: () => Promise.resolve(),
    setType: () => Promise.resolve(),
    comment: () => Promise.resolve(),
    show: (number: number) => Promise.resolve(issues.get(number)),
    rewrite: (number: number, title: string, body: string) => {
      refuse("all");
      Object.assign(issues.get(number) ?? {}, { title, body });
      writes.push(`rewrite ${String(number)}`);
      return Promise.resolve();
    },
    addLabels: (number: number, labels: string[]) => {
      refuse("labels");
      issues.get(number)?.labels.push(...labels);
      return Promise.resolve();
    },
    removeLabels: (number: number, labels: string[]) => {
      const issue = issues.get(number);
      if (issue)
        issue.labels = issue.labels.filter((one) => !labels.includes(one));
      return Promise.resolve();
    },
  } as unknown as Cards;
  return {
    cards,
    issues,
    writes,
    down: (now: "off" | "labels" | "all") => {
      down = now;
    },
  };
}

function thing(records: KobbleStore, signals: string[]) {
  records.saveSorting({
    at: null,
    sorted: signals,
    done: [],
    groups: [
      {
        id: "G-1",
        title: "The checks take too long",
        why: "Clear.",
        signals,
        kind: "handoff",
        topic: "Checking",
        about: "They run long.",
        detail: "The checks should be quick.",
        type: "bug",
        area: null,
        proposals: [],
        again: null,
        card: null,
        exploration: null,
        moved: false,
        fresh: [],
        tryOut: null,
        ticket: WAITING,
      },
    ],
  });
}

function signalIn(records: KobbleStore, id: string, issue?: number) {
  records.put("signals", {
    id,
    type: "bug",
    source: issue ? "backlog" : "errors",
    sourceId: issue ? `#${String(issue)}` : null,
    customer: null,
    persona: null,
    at: "2026-12-16T10:00:00Z",
    text: "Timeout",
    status: "new",
    to: null,
    already: null,
    ...(issue ? { issue: { number: issue, title: "Theirs", url: "u" } } : {}),
  });
}

function setup() {
  const records = store();
  const pretend = board();
  const view: CardView[] = [];
  const decided: string[] = [];
  const tickets = new Tickets({
    store: () => records,
    cards: () => pretend.cards,
    board: () => view,
    busy: () => new Set(),
    decided: (id, did) => decided.push(`${id} ${did}`),
    changed: () => {},
  });
  const ticket = () => records.sorting().groups[0]?.ticket;
  const edit = (title: string) => {
    const sorting = records.sorting();
    records.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) => ({ ...one, title })),
    });
  };
  return { records, pretend, view, decided, tickets, ticket, edit };
}

test("a new thing is one issue in its group, written again only when Sieve's words change", async () => {
  const { records, pretend, tickets, ticket, edit } = setup();
  signalIn(records, "S-0001");
  thing(records, ["S-0001"]);
  await tickets.sync();
  await tickets.sync();
  assert.deepEqual(pretend.writes, ["create 100"]);
  const issue = pretend.issues.get(100);
  assert.ok(issue);
  assert.deepEqual(issue.labels, ["group: Checking"]);
  assert.ok(issue.body.includes(TICKET_MARK));
  assert.equal(ticket()?.number, 100);
  edit("The checks are slow");
  await tickets.sync();
  assert.deepEqual(pretend.writes, ["create 100", "rewrite 100"]);
});

test("what a person wrote on the issue is never written over", async () => {
  const { records, pretend, tickets, ticket, edit } = setup();
  signalIn(records, "S-0001");
  thing(records, ["S-0001"]);
  await tickets.sync();
  Object.assign(pretend.issues.get(100) ?? {}, { title: "My own words" });
  edit("Sieve's new words");
  await tickets.sync();
  assert.equal(pretend.issues.get(100)?.title, "My own words");
  assert.equal(ticket()?.theirs, true);
  assert.equal(records.sorting().groups[0]?.title, "My own words");
});

test("a board that does not answer loses nothing and nothing is made twice", async () => {
  const { records, pretend, tickets, ticket } = setup();
  signalIn(records, "S-0001");
  thing(records, ["S-0001"]);
  pretend.down("all");
  await tickets.sync();
  assert.equal(ticket()?.number, null);
  // Made, then the board fails before it is finished.
  pretend.down("labels");
  await tickets.sync();
  assert.equal(ticket()?.number, 100);
  pretend.down("off");
  await tickets.sync();
  assert.deepEqual(pretend.writes, ["create 100", "rewrite 100"]);
  assert.deepEqual(pretend.issues.get(100)?.labels, ["group: Checking"]);
});

test("somebody else's issue is only given its group; more signals make a ticket of Sieve's own", async () => {
  const { records, pretend, tickets, ticket } = setup();
  pretend.issues.set(7, { title: "Theirs", body: "Theirs", labels: [] });
  signalIn(records, "S-0001", 7);
  thing(records, ["S-0001"]);
  await tickets.sync();
  assert.deepEqual(pretend.writes, []);
  assert.deepEqual(pretend.issues.get(7)?.labels, ["group: Checking"]);
  assert.deepEqual([ticket()?.number, ticket()?.borrowed], [7, true]);
  signalIn(records, "S-0002");
  const sorting = records.sorting();
  records.saveSorting({
    ...sorting,
    groups: sorting.groups.map((one) => ({
      ...one,
      signals: ["S-0001", "S-0002"],
    })),
  });
  await tickets.sync();
  assert.equal(pretend.issues.get(7)?.title, "Theirs");
  assert.match(pretend.issues.get(101)?.body ?? "", /From: #7/);
  assert.equal(ticket()?.borrowed, false);
});

test("closed or moved on where it is kept is a person's decision", async () => {
  const { records, pretend, view, decided, tickets } = setup();
  signalIn(records, "S-0001");
  thing(records, ["S-0001"]);
  await tickets.sync();
  const now = pretend.issues.get(100);
  Object.assign(now ?? {}, { closed: true, stage: null });
  view.push(card(100, { closed: true, stage: null }));
  await tickets.sync();
  Object.assign(now ?? {}, { closed: false, stage: "todo" });
  view[0] = card(100, { stage: "todo" });
  await tickets.sync();
  assert.deepEqual(decided, ["G-1 dismissed", "G-1 card"]);
});

test("a reading of the board older than Take back decides nothing", async () => {
  const { records, pretend, view, decided, tickets } = setup();
  signalIn(records, "S-0001");
  thing(records, ["S-0001"]);
  await tickets.sync();
  // Taken back: the card is in the Backlog again, the builder's last reading
  // still has it in To do.
  Object.assign(pretend.issues.get(100) ?? {}, { stage: "backlog" });
  view.push(card(100, { stage: "todo" }));
  await tickets.sync();
  assert.deepEqual(decided, []);
});

test("Sieve's own ticket never comes back as a signal", async () => {
  const records = store();
  const { work } = boardOf([card(100), card(101)]);
  const { cards } = cardsOf({ 100: `Words\n\n${TICKET_MARK}` });
  await syncOf(records, work, cards).sync.run();
  assert.deepEqual(
    records.all("signals").map((one) => one.sourceId),
    ["#101"],
  );
});

test("a person's edit of somebody else's issue reaches the issue", async () => {
  const { records, pretend, tickets } = setup();
  pretend.issues.set(7, { title: "Theirs", body: "Old words.", labels: [] });
  signalIn(records, "S-0001", 7);
  thing(records, ["S-0001"]);
  await tickets.sync();
  editTicket(records, "G-1", { title: "My title" });
  await tickets.sync();
  assert.equal(pretend.issues.get(7)?.title, "My title");
  assert.equal(pretend.issues.get(7)?.body, "Old words.");
  // The board does not answer: Hand off writes it before the card moves.
  pretend.down("all");
  editTicket(records, "G-1", { detail: "New words." });
  await tickets.sync();
  pretend.down("off");
  const [group] = records.sorting().groups;
  assert.ok(group);
  await handOffGroups(
    [group],
    { store: records, project: ".", cards: () => pretend.cards },
    { done: () => null, failed: () => undefined },
  );
  assert.equal(pretend.issues.get(7)?.body, "New words.");
});
