import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import {
  cardSpec,
  cardText,
  EMPTY_CARD,
  writeLines,
} from "../src/extensions/explorations/card.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import { splitEstimate } from "../src/extensions/explorations/estimate.ts";

// What goes into the spec beside the plan's lines: the pictures older plans
// carry (Mermaid), the board's drawings (a diagram as Mermaid, a drawing in
// HTML as its labels and open spots) and the decided choices, with their
// trade-offs.

const FLOW = "flowchart LR\n  A[Order] --> B[Reminder] --> C[Pickup]";

test("the kobold reads which parts have pictures", () => {
  const card = {
    ...writeLines(EMPTY_CARD, "uiux", [{ text: "A list" }]),
    pictures: [{ area: "uiux" as const, title: "The screens", diagram: FLOW }],
  };
  assert.match(cardText(card), /pictures: “The screens”/);
});

test("the spec carries the pictures as Mermaid and the decisions with their trade-offs", () => {
  let card = writeLines(EMPTY_CARD, "tech", [
    { text: "A check every minute", agreed: true },
  ]);
  // A picture an older plan carries.
  card = {
    ...card,
    pictures: [{ area: "tech", title: "Who talks to whom", diagram: FLOW }],
  };
  card = { ...card, estimate: { low: 40, high: 70, like: [] } };
  const board = {
    things: [
      {
        id: "choice-1",
        kind: "choice",
        agreed: false,
        place: null,
        by: "kobold",
        title: "How is it sent?",
        options: [
          { key: "A", name: "Own list", difference: "" },
          { key: "B", name: "Service holds it", difference: "" },
        ],
        points: [{ label: "Cost | month", cells: { A: "Nothing", B: "Low" } }],
        chosen: "A",
        sources: [
          {
            url: "https://example.com/limits",
            title: "Limits",
            checked: "2026-11-30",
          },
        ],
      },
    ],
    links: [],
  } as unknown as Board;
  const spec = cardSpec(card, board);
  assert.match(
    spec,
    /### Tech\n- A check every minute\n\n\*\*Who talks to whom\*\*\n\n```mermaid\nflowchart LR/,
  );
  assert.match(spec, /### Decisions\n\n\*\*How is it sent\?\*\* Own list/);
  assert.match(spec, /\| \| A · Own list ✓ \| B · Service holds it \|/);
  assert.match(spec, /\| Cost \\\| month \| Nothing \| Low \|/);
  assert.match(
    spec,
    /- \[Limits\]\(https:\/\/example.com\/limits\) \(read 2026-11-30\)/,
  );
  // The estimate still reads as before, after the decisions.
  assert.deepEqual(splitEstimate(spec).estimate, {
    low: 40,
    high: 70,
    like: [],
  });
  assert.deepEqual(partsOf(spec).parts, []);
});

test("the board's drawings go with the card: a diagram as Mermaid, a drawing as its labels and open spots", () => {
  const card = writeLines(EMPTY_CARD, "uiux", [{ text: "A list" }]);
  const fresh = { agreed: false, place: null, by: "kobold" };
  const board = {
    things: [
      {
        id: "diagram-1",
        kind: "diagram",
        title: "Parts",
        diagram: FLOW,
        ...fresh,
      },
      {
        id: "drawing-1",
        kind: "drawing",
        title: "The order list",
        drawing: {
          form: "html",
          html: '<div>Orders</div><div data-open="Delivery time">Ready at</div>',
        },
        ...fresh,
      },
    ],
    links: [],
  } as unknown as Board;
  const spec = cardSpec(card, board);
  assert.match(spec, /### Drawings on the board/);
  assert.match(spec, /\*\*Parts\*\*\n\n```mermaid\nflowchart LR/);
  assert.match(
    spec,
    /\*\*The order list\*\*: Orders \| Ready at \[OPEN: Delivery time\]/,
  );
});
