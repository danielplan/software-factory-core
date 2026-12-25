import assert from "node:assert/strict";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import type { CardView, WorkView } from "../src/api.ts";
import type { Cards } from "../src/cards/cards.ts";
import { fixSignal } from "../src/extensions/signals/actions.ts";
import {
  boardIdeas,
  columnOf,
  factoryView,
  type FactoryView,
} from "../src/extensions/factory/factory-view.ts";
import { signalsView } from "../src/extensions/signals/views.ts";
import { plugsOf } from "./plugs.ts";
import { EXPORT, kobbleFactory } from "./kobble-factory.ts";

// Fixing a signal makes a card in To do, and the Factory board shows where
// each thing is.

test("Fix makes an issue in To do and the signal goes to it; the Factory board shows where things are", async () => {
  const factory = await kobbleFactory(pathToFileURL(EXPORT).href);
  try {
    await factory.press("/api/kobble/sync");
    const made: string[] = [];
    const stages: (string | undefined)[] = [];
    const cards = {
      // Made straight in To do: no read of the board right after adding.
      create: (title: string, _body: string, stage?: string) => {
        made.push(title);
        stages.push(stage);
        return Promise.resolve({ number: 77, url: "https://example.com/77" });
      },
    } as unknown as Cards;
    const signal = await fixSignal(factory.store, "S-0016", () => cards);
    assert.equal(signal.status, "fixed");
    assert.equal(signal.to, "#77");
    assert.deepEqual(made, [
      "Checkout stopped with an error: the payment service took too long to answer",
    ]);
    assert.deepEqual(stages, ["todo"]);
    const x1 = factory.store.get("explorations", "X-1");
    assert.ok(x1);
    factory.store.put("explorations", { ...x1, work: 51 });
    const card = (
      number: number,
      stage: CardView["stage"],
      closed = false,
    ): CardView => ({
      number,
      title: `Card ${String(number)}`,
      stage,
      column: "",
      url: "",
      pullRequest: null,
      closed,
      asks: false,
    });
    const work = {
      cards: [
        card(77, "todo"),
        { ...card(78, "todo"), hint: true },
        card(51, "doing"),
        card(41, "review", true),
        card(9, null),
        card(12, "review"),
        { ...card(14, "backlog"), stuck: true },
        { ...card(15, "backlog"), unfinished: true },
      ],
      problem: null,
      read: null,
      builder: {
        on: true,
        working: {
          number: 51,
          title: "Basket",
          what: "building",
          activity: "Running the checks",
          steps: [],
        },
        also: [],
        activity: null,
        steps: [],
        problem: null,
      },
      coach: { on: false, working: null, also: [], steps: [] },
    } as WorkView;
    const plugs = plugsOf(factory.store);
    const view = factoryView(work, plugs);
    assert.deepEqual(
      view.columns.map((column) => [
        column.id,
        column.cards.map((c) => c.number),
      ]),
      [
        // The board's order, a card handed back with a hint too: that is
        // the order the builder starts them in.
        ["todo", [77, 78]],
        ["building", [51]],
        ["review", [12]],
        ["done", [41]],
      ],
    );
    // A card in no column (or the Backlog) is an idea: it waits in
    // Explorations, not on the Factory page. A stuck one is not an idea,
    // nor one a hand-off made but did not finish.
    assert.deepEqual(
      boardIdeas(work).map((idea) => idea.number),
      [9],
    );
    assert.deepEqual(view.columns[1]?.cards[0]?.from, {
      exploration: "X-1",
      title: x1.title,
      key: "B",
    });
    assert.equal(view.columns[0]?.cards[0]?.fix, true);
    assert.equal(view.columns[0].cards.at(1)?.hint, true);
    assert.equal(view.builder.working, "#51 Basket");
    assert.deepEqual(view.builder.cards, [51]);
    assert.deepEqual(view.builder.now, { 51: "Running the checks" });
    assert.equal(columnOf("#41", work), "Done");
    assert.equal(columnOf("#5", work), null);
    assert.deepEqual(factoryView(null, plugs).connected, false);
    const signals = signalsView(
      factory.store,
      { connected: true, address: null, last: null, next: null, problem: null },
      {
        personas: plugs.personas.all(),
        tests: plugs.tests.now(),
        column: (issue) => columnOf(issue, work),
        interviews: [],
        sorting: {
          sorting: false,
          at: null,
          groups: [],
          working: [],
          done: [
            {
              did: "card",
              id: "#41",
              title: "Basket",
              column: null,
              back: false,
            },
            {
              did: "added",
              id: "#41",
              title: "Basket",
              column: null,
              back: false,
            },
          ],
          unsorted: [],
          next: [],
          icons: {},
          putAway: [],
          doing: null,
          progress: null,
          texts: 0,
          last: [],
          problem: null,
        },
      },
    );
    assert.equal(
      signals.signals.find((s) => s.id === "S-0015")?.workColumn,
      "Done",
    );
    // Done says the column a card it made is in now.
    assert.deepEqual(
      signals.sorting.done.map((one) => one.column),
      ["Done", null],
    );
    const page = await factory.read<FactoryView>("/api/kobble/factory");
    assert.equal(page.connected, false);
  } finally {
    factory.close();
  }
});
