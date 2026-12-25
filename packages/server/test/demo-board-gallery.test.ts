import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore, type Thing } from "@software-factory/core";

import {
  checkHtml,
  openSpots,
  saysOf,
  spotAnswers,
} from "../src/extensions/explorations/drawing-html.ts";
import { ACME } from "./kobble-factory.ts";

// Kobble's demo holds one exploration with every kind of board card in its
// hard states (long words, a trade-off table, several answers, many ways), so
// a check of a change to the board can see them all at once, on main and in
// the copy (card 567). This test keeps the gallery whole: each kind the card
// names stays in it.

const store = new KobbleStore(join(ACME, "factory"));
const gallery = store
  .all("explorations")
  .find((one) => one.title === "Board gallery");

type Choice = Extract<Thing, { kind: "choice" }>;
type Drawing = Extract<Thing, { kind: "drawing" }>;

const things = (): Thing[] => (gallery ? store.board(gallery.id).things : []);
const choices = (): Choice[] =>
  things().filter((thing): thing is Choice => thing.kind === "choice");
const drawings = (): Drawing[] =>
  things().filter((thing): thing is Drawing => thing.kind === "drawing");
const htmlOf = (drawing: Drawing): string =>
  drawing.drawing.form === "html" ? drawing.drawing.html : "";

test("the demo has an exploration named Board gallery, still open", () => {
  assert.ok(gallery, "the Board gallery exploration is in the demo");
  assert.equal(gallery.status, "exploring");
});

test("the gallery's trade-off choice holds the hard states of its table", () => {
  const one = choices().find((choice) => (choice.points ?? []).length > 0);
  assert.ok(one, "a choice with a trade-off table");
  assert.ok(one.options.length >= 3, "several options");
  assert.ok(
    one.options.some((option) => option.name.length > 50),
    "a long option name",
  );
  assert.ok(
    one.options.some((option) => option.difference.length > 120),
    "a long line under an option",
  );
  assert.ok(
    one.options.some((option) => (option.expert ?? "").length > 0),
    "an Expert note",
  );
  assert.ok(one.recommended, "a recommended option");
  assert.ok(one.chosen, "a picked option");
  assert.ok(
    (one.points ?? []).some((point) =>
      Object.values(point.cells).some((cell) => cell.length > 80),
    ),
    "a long cell in the table",
  );
});

test("the gallery has a plain list choice and one of each way to answer", () => {
  const all = choices();
  assert.ok(
    all.some(
      (choice) =>
        (choice.points ?? []).length === 0 &&
        (choice.mode ?? "one") === "one" &&
        choice.chosen === null,
    ),
    "a plain list, not answered yet",
  );
  for (const mode of ["several", "scope", "order", "amount"] as const)
    assert.ok(
      all.some((choice) => choice.mode === mode),
      `a choice answered as ${mode}`,
    );
  const several = all.find((choice) => choice.mode === "several");
  assert.ok((several?.picked ?? []).length > 0, "several ticked");
  const amount = all.find((choice) => choice.mode === "amount");
  assert.ok(amount?.amount, "an amount with its scale");
});

test("the gallery has a sketch with open spots and tappable answers", () => {
  // Read the way the server reads a sketch, so what the page offers to tap
  // is what the gallery holds.
  const sketch = drawings().find(
    (drawing) => openSpots(htmlOf(drawing)).length > 0,
  );
  assert.ok(sketch, "a sketch with an open spot");
  const answers = spotAnswers(htmlOf(sketch));
  assert.ok(
    answers.some((spot) => spot.choices.length >= 2),
    "answers to tap",
  );
  assert.ok(saysOf(htmlOf(sketch)).length > 0, "a spot that says");
  assert.equal(
    checkHtml(htmlOf(sketch)),
    htmlOf(sketch),
    "a sketch Doodle may draw",
  );
});

test("the gallery has sketches that need their card to grow, and a small one", () => {
  const all = drawings().map(htmlOf);
  assert.ok(
    all.some((html) => (html.match(/min-width:0/g) ?? []).length >= 6),
    "six boxes in a row that may shrink to nothing",
  );
  assert.ok(
    all.some((html) => /data-new="[^"]{20,}"/.test(html)),
    "a long label on a small box",
  );
  assert.ok(
    all.some((html) => /<td data-new=/.test(html) && /a{40}/.test(html)),
    "a marked table cell and a very long address",
  );
  assert.ok(
    all.some((html) => html.length < 60),
    "a small thing",
  );
});

test("the gallery has Doodle's notes in their hard case: a part marked three times, with words below", () => {
  assert.ok(
    drawings().some(
      (drawing) =>
        "note" in drawing.drawing &&
        (htmlOf(drawing).match(/data-new="Kind chip"/g) ?? []).length === 3,
    ),
  );
});

test("the gallery has stacked ways: several drawings, each its own way", () => {
  const ways = drawings()
    .map((drawing) => drawing.way)
    .filter((way) => way !== undefined);
  assert.ok(new Set(ways).size >= 3, "three ways side by side");
});

test("the gallery has technical ways beside the ways a person sees: their own set, one with a very long title", () => {
  const technical = drawings().filter((drawing) => drawing.technical);
  assert.ok(technical.length >= 2, "two technical ways side by side");
  assert.ok(
    technical.every((drawing) => drawing.way),
    "each with its way",
  );
  assert.ok(
    technical.some((drawing) => drawing.title.length > 80),
    "a long title",
  );
  assert.ok(
    drawings().some((drawing) => drawing.way && !drawing.technical),
    "product ways stay beside them",
  );
});

test("the gallery has a prototype card, a Mermaid diagram and a long plan", () => {
  assert.ok(gallery);
  const kinds = new Set(things().map((thing) => thing.kind));
  assert.ok(kinds.has("prototype"), "a prototype card");
  assert.ok(kinds.has("diagram"), "a diagram card");
  const diagram = things().find((thing) => thing.kind === "diagram");
  assert.ok(
    diagram?.kind === "diagram" &&
      /^(flowchart|sequenceDiagram|graph)/.test(diagram.diagram),
    "a Mermaid diagram",
  );
  const plan = store.card(gallery.id);
  assert.ok(plan, "a plan card");
  const lines = [...plan.product, ...plan.uiux, ...plan.tech, ...plan.testing];
  assert.ok(lines.length >= 12, "a long plan: many lines");
  assert.ok(
    lines.some((line) => line.text.length > 200),
    "a long line in the plan",
  );
  assert.ok(
    lines.some((line) => !line.agreed),
    "a line still proposed",
  );
  assert.ok((plan.pictures ?? []).length > 0, "a picture in the plan");
});

test("the gallery has a table still waiting and interactive sketches, one sent", () => {
  assert.ok(
    choices().some(
      (choice) => (choice.points ?? []).length > 0 && choice.chosen === null,
    ),
    "a table waiting for its pick",
  );
  const tried = drawings().filter(
    (one) => one.drawing.form === "html" && one.drawing.interactive,
  );
  assert.ok(tried.some((one) => !one.sent));
  assert.ok(tried.some((one) => one.sent));
  for (const one of tried)
    assert.equal(checkHtml(htmlOf(one), true), htmlOf(one));
});

test("the gallery holds the hard states of cards with no type", () => {
  const cards = things().flatMap((one) => (one.kind === "card" ? [one] : []));
  assert.ok(
    cards.some((card) => card.title.length > 80),
    "a long title",
  );
  assert.ok(
    cards.some((card) => card.versions.length > 1),
    "versions",
  );
  assert.ok(
    cards.some((card) => card.away),
    "one put away",
  );
  assert.ok(
    cards.some((card) => card.sent),
    "one with something tapped",
  );
  assert.ok(
    cards.some((card) => card.versions[0]?.format === "md"),
    "Markdown",
  );
});

test("the gallery has a card that runs the app, with as many addresses as it can hold, some long", () => {
  const app = things().find((one) => one.kind === "card" && one.branch);
  assert.ok(app?.kind === "card");
  assert.equal(app.moments?.length, 8);
  assert.ok((app.moments ?? []).some((one) => one.name.length > 30));
});
