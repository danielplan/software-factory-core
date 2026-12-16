import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import {
  handOff,
  prototypeToHandOff,
} from "../src/extensions/explorations/actions.ts";
import {
  areasOf,
  cardSpec,
  cardText,
  doodlesIdeas,
  EMPTY_CARD,
  hasCard,
  ideasHeldBack,
  lineAct,
  lineWords,
  withEstimate,
  writeLines,
} from "../src/extensions/explorations/card.ts";
import { cardWriter } from "../src/extensions/explorations/hand-off-now.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import { splitEstimate } from "../src/extensions/explorations/estimate.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The plan card: the kobold writes it while the team talks, each line
// agreed or proposed (with why); what is still open is its agenda; at
// hand-off it is the spec.

const board = {
  things: [
    {
      id: "choice-1",
      kind: "choice",
      agreed: true,
      place: null,
      by: "kobold",
      title: "Which email service?",
      options: [{ key: "A", name: "Resend", difference: "" }],
      chosen: "A",
    },
  ],
  links: [],
} as unknown as Board;

test("an agreed line is the team's; a proposed one says why", () => {
  const card = writeLines(EMPTY_CARD, "tech", [
    { text: "Email via Resend", agreed: true },
    { text: "Key kept on the server", agreed: false, why: "never in the app" },
  ]);
  assert.deepEqual(card.tech, [
    { id: "l-1", text: "Email via Resend", agreed: true },
    {
      id: "l-2",
      text: "Key kept on the server",
      agreed: false,
      why: "never in the app",
    },
  ]);
  assert.throws(() => writeLines(card, "tech", [{ id: "l-9" }]), /no line/);
  // Changed by its id, in place; taken off by its id.
  const changed = writeLines(
    card,
    "tech",
    [{ id: "l-2", agreed: true }],
    ["l-1"],
  );
  assert.deepEqual(changed.tech, [
    { id: "l-2", text: "Key kept on the server", agreed: true },
  ]);
});

test("what is still open: missing, only proposed, or questioned; testing never asks", () => {
  assert.equal(hasCard(EMPTY_CARD), false);
  let card = writeLines(EMPTY_CARD, "product", [
    { text: "A reminder before pickup", agreed: true },
  ]);
  card = writeLines(card, "uiux", [
    { text: "Unsubscribe link in each email", why: "the legal minimum" },
  ]);
  card = writeLines(card, "testing", [{ text: "A test sends one" }]);
  assert.deepEqual(areasOf(card), {
    product: "agreed",
    uiux: "proposed",
    tech: "missing",
  });
  assert.match(
    cardText(card),
    /Still open: UI\/UX \(proposed\), Tech \(missing\)/,
  );
  // The team agrees to the proposal, and questions the product line.
  card = lineAct(card, { act: "agree", lines: ["l-2"] });
  card = lineAct(card, { act: "question", line: "l-1" });
  assert.deepEqual(areasOf(card), {
    product: "proposed",
    uiux: "agreed",
    tech: "missing",
  });
  assert.match(cardText(card), /Questioned by the team: l-1/);
  assert.throws(() => lineAct(card, { act: "question", line: "l-9" }));
  // Saying how a line should change keeps it open, in words for Doodle.
  const change = {
    act: "change",
    line: "l-2",
    words: "Only on weekdays",
  } as const;
  assert.equal(lineAct(card, change).uiux[0]?.questioned, true);
  assert.match(
    lineWords(card, change),
    /About “Unsubscribe link in each email” in the plan: Only on weekdays/,
  );
});

test("at hand-off the card is the spec, as the kobold wrote it", () => {
  let card = writeLines(EMPTY_CARD, "tech", [
    { text: "Email via Resend", why: "the cheapest" },
  ]);
  card = writeLines(card, "product", [
    { text: "Two hours before", agreed: true },
  ]);
  card = withEstimate(card, { low: 40, high: 70, like: [63] });
  const spec = cardSpec(card);
  assert.match(spec, /### Product\n- Two hours before/);
  assert.match(spec, /### UI\/UX\n- _Proposed:_ the builder decides\./);
  assert.match(
    spec,
    /### Tech\n- _Proposed:_ Email via Resend \(the cheapest\)/,
  );
  assert.doesNotMatch(spec, /### Testing/);
  // The estimate line reads as the spec writer's did.
  assert.deepEqual(splitEstimate(spec).estimate, {
    low: 40,
    high: 70,
    like: [63],
  });
});

test("over the limit, the parts go with the card as the spec writer's did", () => {
  const part = (title: string) => ({
    title,
    spec: `Builds ${title}.`,
    estimate: { low: 20, high: 40, like: [] },
  });
  assert.throws(
    () =>
      withEstimate(EMPTY_CARD, { low: 90, high: 150, like: [] }, [part("x")]),
    /two parts or more/,
  );
  const card = withEstimate(
    writeLines(EMPTY_CARD, "product", [{ text: "Reminders" }]),
    { low: 90, high: 150, like: [] },
    [part("Email first"), part("Then the setting")],
  );
  const { parts } = partsOf(cardSpec(card));
  assert.deepEqual(
    parts.map((one) => one.title),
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

test("the hand-off reads the card the kobold wrote", async () => {
  const factory = await explorationsFactory();
  try {
    agreeAll(factory.store);
    let card = writeLines(EMPTY_CARD, "product", [
      { text: "Pay before the basket waits", agreed: true },
    ]);
    card = writeLines(card, "uiux", [{ text: "A Pay button on the basket" }]);
    card = writeLines(card, "tech", [{ text: "The shop's own payments" }]);
    factory.store.saveCard("X-1", card);
    const made: string[] = [];
    await handOff(
      factory.store,
      "X-1",
      cardsInto(made),
      cardWriter(factory.store, "X-1", () => Promise.resolve(null)),
    );
    assert.match(made[0] ?? "", /### Product\n- Pay before the basket waits/);
  } finally {
    await factory.close();
  }
});

test("the plan never holds the hand-off back: only a choice still open on the board does", () => {
  const open = {
    things: [{ ...board.things[0], chosen: null }],
    links: [],
  } as unknown as Board;
  assert.throws(
    () => prototypeToHandOff(open),
    /choice-1 is still open: the team decides it on the board first/,
  );
  assert.equal(prototypeToHandOff(board), undefined);
  assert.equal(prototypeToHandOff({ things: [], links: [] }), undefined);
  // A line the team questioned does not hold it back either.
  const card = lineAct(
    writeLines(EMPTY_CARD, "product", [{ text: "Reminders" }]),
    {
      act: "question",
      line: "l-1",
    },
  );
  assert.equal(hasCard(card), true);
});

test("a line is Doodle's own only when the team handed it over; any other line it thought of is held for the team", () => {
  let card = writeLines(EMPTY_CARD, "tech", [
    { text: "Email via Resend", agreed: true },
    { text: "Sieve round before the build", why: "seems right" },
    { text: "Key kept on the server", handedOver: true, why: "you decide" },
  ]);
  card = writeLines(card, "testing", [{ text: "A test sends one" }]);
  assert.deepEqual(card.tech[2], {
    id: "l-3",
    text: "Key kept on the server",
    agreed: false,
    handedOver: true,
    why: "you decide",
  });
  // Doodle's idea: not decided, not handed over (testing counts too).
  assert.deepEqual(
    doodlesIdeas(card).map((one) => one.id),
    ["l-2", "l-4"],
  );
  assert.match(
    cardText(card),
    /l-2 \(DOODLE'S IDEA, not confirmed; why: seems right\)/,
  );
  assert.match(cardText(card), /l-3 \(left to you by the team/);
  assert.match(
    cardText(card),
    /Doodle's ideas not confirmed by the team: l-2, l-4/,
  );
  const held = ideasHeldBack(card);
  assert.match(held ?? "", /I assumed 2 things; let's go through them/);
  assert.match(held ?? "", /Yes, Change, or "you decide"/);

  // Each answered: the team's Yes agrees it, "you decide" hands it over.
  card = lineAct(card, { act: "agree", lines: ["l-2"] });
  assert.deepEqual(card.tech[1], {
    id: "l-2",
    text: "Sieve round before the build",
    agreed: true,
  });
  card = writeLines(card, "testing", [{ id: "l-4", handedOver: true }]);
  assert.deepEqual(doodlesIdeas(card), []);
  assert.equal(ideasHeldBack(card), null);
  assert.equal(ideasHeldBack(null), null);
  // Once the team agrees, nothing stays of "left to Doodle".
  assert.equal(
    writeLines(card, "tech", [{ id: "l-3", agreed: true }]).tech[2]?.handedOver,
    undefined,
  );
});
