// The plan of an exploration (card #985): one text in three parts, written a
// passage at a time, its versions kept, nothing a person wrote changed without
// their say and nothing quoted from what somebody said; sent, it is the spec.

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore, PlanCard } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import {
  handOff,
  prototypeToHandOff,
} from "../src/extensions/explorations/actions.ts";
import { planSpec, withEstimate } from "../src/extensions/explorations/card.ts";
import { splitEstimate } from "../src/extensions/explorations/estimate.ts";
import { cardWriter } from "../src/extensions/explorations/hand-off-now.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import {
  changed,
  NO_PLAN_CARD,
  personsLines,
  planNow,
  quoted,
  savePlan,
  textOfLines,
  unanswered,
} from "../src/extensions/explorations/plan-text.ts";
import { personWrotePlan } from "../src/extensions/explorations/talk-card.ts";
import { explorationsFactory } from "./explorations-factory.ts";

test("new words go to their part, the three parts stay in order, and a passage is replaced", () => {
  let plan = changed("", { part: "behind", text: "A check every minute." });
  plan = changed(plan, { part: "does", text: "Says when to pick up." });
  plan = changed(plan, { part: "does", text: "Once a day." });
  assert.equal(
    plan,
    "## What it does\n\nSays when to pick up.\n\nOnce a day.\n\n## What happens behind the scenes\n\nA check every minute.",
  );
  assert.match(
    changed(plan, { find: "Once a day.", text: "Twice a day." }),
    /Twice a day\./,
  );
  assert.doesNotMatch(
    changed(plan, { find: "Once a day.", text: "" }),
    /Once|\n\n\n/,
  );
  assert.throws(() => changed(plan, { find: "Nowhere", text: "x" }), /once/);
  assert.throws(() => changed(plan, { find: "a", text: "x" }), /once/);
  assert.throws(() => changed(plan, { text: "x" }), /which part/);
});

test("what somebody said is never taken over word for word", () => {
  const said = [
    "I fill the basket on my phone and it is gone in the evening when I pay.",
  ];
  assert.ok(
    quoted("The basket is gone in the evening when I pay, so keep it.", said),
  );
  assert.equal(
    quoted("Keep the basket until the evening payment.", said),
    null,
  );
});

test("a person's words are theirs, every version is kept, and old lines become the first text", async () => {
  const factory = await explorationsFactory();
  try {
    const { store } = factory;
    const lines: PlanCard = {
      ...NO_PLAN_CARD,
      product: [{ id: "l-1", text: "A reminder", agreed: true }],
      tech: [{ id: "l-2", text: "A new table", agreed: false }],
    };
    store.saveCard("X-1", lines);
    assert.equal(planNow(store, "X-1"), "## What it does\n\n- A reminder");
    assert.equal(textOfLines(lines), planNow(store, "X-1"));
    assert.deepEqual(unanswered(lines), ["A new table"]);

    personWrotePlan(
      store,
      "X-1",
      "## What it does\n\n- A reminder\n\nNever on Sundays.",
    );
    savePlan(store, "X-1", `${planNow(store, "X-1")}\n\nAt nine.`, "kobold");
    const history = store.card("X-1")?.history ?? [];
    assert.deepEqual(
      history.map((one) => one.by),
      ["kobold", "person", "kobold"],
    );
    assert.deepEqual(personsLines(history, planNow(store, "X-1")), [
      "Never on Sundays.",
    ]);
  } finally {
    await factory.close();
  }
});

const choice = {
  id: "choice-1",
  kind: "choice",
  agreed: true,
  place: null,
  by: "kobold",
  title: "Which email service?",
  options: [{ key: "A", name: "Resend", difference: "" }],
  chosen: "A",
};
const board = { things: [choice], links: [] } as unknown as Board;

test("sent, the plan is the spec: its words, its pictures, the estimate and the parts", () => {
  const card = withEstimate(NO_PLAN_CARD, { low: 40, high: 70, like: [63] });
  const spec = planSpec(
    "## What people see\n\n![The list](card:card-2)",
    card,
    board,
    new Map([["card-2", { file: "a.png", link: "pictures/a.png" }]]),
  );
  assert.match(spec, /!\[The list\]\(pictures\/a\.png\)/);
  assert.match(spec, /### Decisions/);
  assert.deepEqual(splitEstimate(spec).estimate, {
    low: 40,
    high: 70,
    like: [63],
  });
  assert.match(
    planSpec("![The list](card:card-2)", null),
    /\(Picture: The list, on the board's card-2\.\)/,
  );
});

test("over the limit, the parts go with the plan as the spec writer's did", () => {
  const part = (title: string) => ({
    title,
    spec: `Builds ${title}.`,
    estimate: { low: 20, high: 40, like: [] },
  });
  const estimate = { low: 90, high: 150, like: [] };
  assert.throws(
    () => withEstimate(NO_PLAN_CARD, estimate, [part("x")]),
    /two parts or more/,
  );
  const card = withEstimate(NO_PLAN_CARD, estimate, [
    part("Email first"),
    part("Then the setting"),
  ]);
  assert.deepEqual(
    partsOf(planSpec("Reminders.", card)).parts.map((one) => one.title),
    ["Email first", "Then the setting"],
  );
});

function cardsInto(made: string[]): () => Cards {
  const cards = {
    create: (_title: string, body: string) => {
      made.push(body);
      return Promise.resolve({ number: 52, url: "https://example.com/52" });
    },
    move: () => Promise.resolve(),
  } as unknown as Cards;
  return () => cards;
}

function agreeAll(store: KobbleStore): void {
  const now = store.board("X-1");
  store.saveBoard("X-1", {
    ...now,
    things: now.things
      .filter((one) => one.kind !== "prototype")
      .map((one) => ({ ...one, agreed: true })),
  });
}

test("the hand-off reads the plan as written", async () => {
  const factory = await explorationsFactory();
  try {
    agreeAll(factory.store);
    savePlan(
      factory.store,
      "X-1",
      "## What it does\n\nPay before the basket waits.",
      "kobold",
    );
    const made: string[] = [];
    await handOff(
      factory.store,
      "X-1",
      cardsInto(made),
      cardWriter(factory.store, "X-1", () => Promise.resolve(null)),
    );
    assert.match(made[0] ?? "", /Pay before the basket waits\./);
  } finally {
    await factory.close();
  }
});

test("the plan never holds the hand-off back: only a choice still open on the board does", () => {
  const open = {
    things: [{ ...choice, chosen: null }],
    links: [],
  } as unknown as Board;
  assert.throws(
    () => prototypeToHandOff(open),
    /choice-1 is still open: the team decides it on the board first/,
  );
  assert.equal(prototypeToHandOff(board), undefined);
});
