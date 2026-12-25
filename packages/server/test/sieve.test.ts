// Sieve's folder, its tools and its one run: the promises hold whatever the
// agent tries, and what it places is saved at once.

import assert from "node:assert/strict";

import { join } from "node:path";

import type { KobbleStore } from "@software-factory/core";
import { describe, it } from "node:test";

import {
  listSignals,
  listTickets,
  read,
  search,
} from "../src/extensions/signals/sieve-read.ts";

import { takeOut } from "../src/extensions/signals/sieve-take.ts";
import { putAway, writeTicket } from "../src/extensions/signals/sieve-write.ts";

import { setup } from "./sieve-fixture.ts";

const TICKET = {
  title: "The basket is empty later",
  text: "What is put in the basket should still be there on return.",
  group: "Basket",
  type: "bug" as const,
  way: "easy" as const,
  signals: ["S-0002"],
};

const statusOf = (store: KobbleStore, id: string) =>
  store.get("signals", id)?.status;

describe("write ticket", () => {
  it("saves the ticket and marks its signals at once", () => {
    const { deps, store } = setup();
    writeTicket(deps, TICKET);
    const [group] = store.sorting().groups;
    assert.partialDeepStrictEqual(group, {
      id: "G-1",
      signals: ["S-0002"],
      kind: "handoff",
      way: "easy",
      ticket: { number: null },
    });
    assert.ok(store.sorting().sorted.includes("S-0002"));
  });

  it("keeps one signal on one ticket and the version before", () => {
    const { deps, store } = setup({ board: false });
    writeTicket(deps, { ...TICKET, signals: ["S-0002", "S-0003"] });
    writeTicket(deps, {
      ...TICKET,
      title: "Delivery times are unclear",
      signals: ["S-0003"],
    });
    writeTicket(deps, { ticket: "G-1", text: "A shorter text." });
    const [first, second] = store.sorting().groups;
    assert.deepEqual(first?.signals, ["S-0002"]);
    assert.equal(first.before?.detail, TICKET.text);
    assert.deepEqual(second?.signals, ["S-0003"]);
  });

  it("only adds signals to a ticket a person worked on", () => {
    const { deps, store } = setup();
    writeTicket(deps, TICKET);
    const sorting = store.sorting();
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) => ({ ...one, moved: true })),
    });
    assert.throws(
      () => writeTicket(deps, { ticket: "G-1", text: "Other words." }),
      new RegExp("only the signals to add"),
    );
    // A better title is only a suggestion.
    assert.ok(
      writeTicket(deps, { ticket: "G-1", title: "Other" }).includes(
        "only suggested",
      ),
    );
    assert.equal(store.sorting().groups[0]?.title, TICKET.title);
    assert.partialDeepStrictEqual(store.sorting().groups[0]?.proposals, [
      { act: "rename", title: "Other" },
    ]);
    assert.throws(
      () => putAway(deps, ["S-0002"], "no"),
      new RegExp("its signals stay"),
    );
    writeTicket(deps, { ticket: "G-1", signals: ["S-0003"] });
    assert.partialDeepStrictEqual(store.sorting().groups[0], {
      title: TICKET.title,
      signals: ["S-0002", "S-0003"],
      fresh: ["S-0003"],
    });
  });

  it("joins a ticket into another, and leaves the board's issue to be closed", () => {
    const { deps, store } = setup();
    writeTicket(deps, TICKET);
    writeTicket(deps, { ...TICKET, title: "Delivery", signals: ["S-0003"] });
    const sorting = store.sorting();
    const ticket = {
      number: 12,
      url: "https://example.com/12",
      borrowed: false,
      wrote: null,
      theirs: false,
    };
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) =>
        one.id === "G-2" ? { ...one, ticket } : one,
      ),
    });
    writeTicket(deps, { ticket: "G-1", joins: ["G-2"] });
    assert.deepEqual(
      store.sorting().groups.map((one) => [one.id, one.signals]),
      [["G-1", ["S-0002", "S-0003"]]],
    );
    assert.deepEqual(store.sorting().closing, [{ number: 12, into: "G-1" }]);
    assert.throws(
      () => writeTicket(deps, { ticket: "G-1", joins: ["G-1"] }),
      new RegExp("join itself"),
    );
  });

  it("names a dismissed one heard again, and only cards and explorations that are there", () => {
    const { deps, store } = setup();
    store.saveSorting({
      ...store.sorting(),
      done: [
        {
          did: "dismissed",
          id: null,
          title: "Dark mode",
          at: "2026-12-03T10:00:00.000Z",
        },
      ],
    });
    assert.ok(listTickets(deps).includes("D-1 dismissed on 2026-12-03"));
    assert.throws(
      () => writeTicket(deps, { ...TICKET, again: "D-7" }),
      new RegExp("no dismissed D-7"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, card: 9 }),
      new RegExp("no open card #9"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, exploration: "X-9" }),
      new RegExp("no exploration X-9"),
    );
    writeTicket(deps, { ...TICKET, again: "D-1", card: 41 });
    assert.partialDeepStrictEqual(store.sorting().groups[0], {
      again: { dismissed: "2026-12-03T10:00:00.000Z", people: 1 },
      card: 41,
    });
  });

  it("refuses somebody's words, and a clear one nothing agreed", () => {
    const { deps, store } = setup();
    const signal = store.get("signals", "S-0002");
    if (!signal) throw new Error("no signal");
    store.put("signals", {
      ...signal,
      source: "app",
      text: "my basket was completely empty when I came back on Tuesday evening",
    });
    assert.throws(
      () =>
        writeTicket(deps, {
          ...TICKET,
          text: "Somebody: my basket was completely empty when I came back on Tuesday evening.",
        }),
      new RegExp("repeats what somebody said"),
    );
    const clear = { ...TICKET, way: "clear" as const };
    assert.throws(() => writeTicket(deps, clear), new RegExp("is neither"));
    assert.throws(
      () => writeTicket(deps, { ...clear, agreed: "../outside.md" }),
      new RegExp("is neither"),
    );
    assert.throws(
      () => writeTicket(deps, { ...clear, type: "wish", agreed: "#41" }),
      new RegExp("Only something broken"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, way: "open" }),
      new RegExp("question to decide"),
    );
    assert.deepEqual(store.sorting().groups, []);
    writeTicket(deps, { ...clear, agreed: "#41" });
    assert.equal(store.sorting().groups[0]?.agreed, "#41");
  });

  it("refuses what is not whole, unknown or dealt with", () => {
    const { deps } = setup();
    assert.throws(
      () => writeTicket(deps, { title: "x" }),
      new RegExp("needs a title"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, signals: [] }),
      new RegExp("at least one signal"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, signals: ["S-9999"] }),
      new RegExp("no signal"),
    );
    assert.throws(
      () => writeTicket(deps, { ticket: "G-9" }),
      new RegExp("no ticket"),
    );
    putAway(deps, ["S-0002"], "Said before.");
    assert.throws(
      () => writeTicket(deps, TICKET),
      new RegExp("already dealt with"),
    );
  });
});

describe("put away and take out", () => {
  it("puts away only with a reason, and keeps the signal", () => {
    const { deps, store } = setup();
    assert.throws(() => putAway(deps, ["S-0002"], " "), new RegExp("reason"));
    assert.equal(statusOf(store, "S-0002"), "new");
    putAway(deps, ["S-0002"], "Fixed in 1.2.");
    assert.partialDeepStrictEqual(store.get("signals", "S-0002"), {
      status: "dismissed",
      putAway: "Fixed in 1.2.",
    });
  });

  it("takes out only words that are in the text, once", () => {
    const { deps, store } = setup();
    store.put("interviews", {
      id: "I-0001",
      title: "A call",
      at: "2026-01-02T10:00:00.000Z",
      medium: "text",
      file: null,
      state: "reading",
      text: "Well.\nI cannot find   where the prices are kept. That is it.",
      problem: null,
      signals: [],
    });
    const said = {
      interview: "I-0001",
      quote: "I cannot find where the prices are kept.",
      meant: "Prices are hard to find.",
      type: "wish" as const,
    };
    assert.ok(listSignals(deps, false).includes("I-0001: A call"));
    assert.throws(
      () => takeOut(deps, { ...said, quote: "I never find the prices." }),
      new RegExp("not in the text"),
    );
    assert.ok(takeOut(deps, said).includes("Taken out"));
    assert.ok(takeOut(deps, said).includes("taken out before"));
    assert.equal(store.get("interviews", "I-0001")?.signals.length, 1);
    assert.ok(read(deps, "I-0001").includes("where the prices"));
    assert.throws(
      () => takeOut(deps, { ...said, interview: "I-0009" }),
      new RegExp("no text"),
    );
  });
});

describe("what Sieve can look at", () => {
  it("lists, reads and searches", async () => {
    const { deps } = setup({ history: () => Promise.resolve("abc fixed") });
    writeTicket(deps, { ...TICKET, question: "Keep it how long?" });
    assert.ok(!listSignals(deps, false).includes("S-0002"));
    assert.ok(listSignals(deps, true).includes("S-0002"));
    assert.ok(listTickets(deps).includes("G-1 [Basket; easy]"));
    assert.ok(read(deps, "G-1").includes("Keep it how long?"));
    assert.ok(read(deps, "S-0002").includes("S-0002"));
    assert.throws(() => read(deps, "I-0009"), new RegExp("nothing called"));
    const found = await search(deps, "basket");
    assert.ok(found.includes("#41 (done)"));
    assert.ok(found.includes("X-1 (exploring)"));
    assert.ok(found.includes("abc fixed"));
    await assert.rejects(search(deps, "a"), new RegExp("Give a word"));
  });
});
