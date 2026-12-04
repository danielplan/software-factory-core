import assert from "node:assert/strict";
import { test } from "node:test";

import type { Edge } from "@xyflow/react";

import {
  edgesOf,
  nodesOf,
} from "../src/extensions/explorations/board/nodes.ts";
import {
  type Made,
  PROTOTYPE_WIDTH,
  VARIANT_WIDTH,
} from "../src/extensions/explorations/board/variant-cards.ts";
import {
  BELOW,
  BESIDE,
  forLayout,
  hangingPlace,
  thingIdOf,
  variantCardId,
} from "../src/extensions/explorations/board/variant-nodes.ts";

// While a prototype has two or more variants to compare, each is a card of
// its own: dragged on its own, kept where a person put it, else hung under
// the prototype's card side by side; the choice's arrow leads into each.

const prototype = (more: Partial<Made> = {}): Made => ({
  id: "prototype-a",
  kind: "prototype",
  agreed: false,
  place: null,
  by: "kobold",
  key: "A",
  name: "Reminders",
  difference: "",
  branch: "proto/X-1-a",
  tests: [],
  variants: [
    { key: "A", name: "By text", difference: "a text" },
    { key: "B", name: "By email", difference: "an email" },
  ],
  ...more,
});

const pageOf = (made: Made) =>
  ({
    exploration: { id: "X-1", problem: "A problem" },
    board: {
      things: [
        { id: "choice-1", kind: "choice", place: null, by: "kobold" },
        made,
      ],
      links: [{ id: "l1", from: "choice-1", to: made.id, label: "A · B" }],
    },
    runs: [],
  }) as never;

test("each variant is a card of its own, kept where a person put it", () => {
  const made = prototype({ variantPlaces: { B: { x: 10, y: 20 } } });
  const nodes = nodesOf(pageOf(made), [], { pointed: null, attached: [] });
  assert.deepEqual(
    nodes.map((n) => [n.id, n.type, n.data.variant ?? "", n.data.place]),
    [
      ["choice-1", "choice", "", null],
      ["prototype-a", "prototype", "", null],
      ["prototype-a~A", "variant", "A", null],
      ["prototype-a~B", "variant", "B", { x: 10, y: 20 }],
    ],
  );
  assert.equal(nodes[2]?.width, VARIANT_WIDTH);
  assert.equal(thingIdOf("prototype-a~B"), "prototype-a");
  assert.equal(thingIdOf("prototype-a"), "prototype-a");
  // The choice's arrow leads into each variant's card.
  assert.deepEqual(
    edgesOf(pageOf(made)).map((edge) => [edge.target, edge.label]),
    [
      ["prototype-a~A", "A"],
      ["prototype-a~B", "B"],
    ],
  );
  // One way only: no cards of its own, the arrow into the prototype.
  const one = prototype({
    variants: [{ key: "B", name: "B", difference: "" }],
  });
  assert.equal(
    nodesOf(pageOf(one), [], { pointed: null, attached: [] }).length,
    2,
  );
  assert.equal(edgesOf(pageOf(one))[0]?.target, "prototype-a");
});

test("the layout makes room under the prototype's card for the variants nobody moved", () => {
  const boxes = [
    { id: "choice-1", width: 260, height: 200, place: null },
    { id: "prototype-a", width: PROTOTYPE_WIDTH, height: 150, place: null },
    { id: "prototype-a~A", width: VARIANT_WIDTH, height: 400, place: null },
    { id: "prototype-a~B", width: VARIANT_WIDTH, height: 420, place: null },
  ];
  const arrows = [
    { id: "l1~A", source: "choice-1", target: "prototype-a~A" },
    { id: "l1~B", source: "choice-1", target: "prototype-a~B" },
  ] as Edge[];
  const laid = forLayout(boxes, arrows);
  assert.deepEqual(
    laid.boxes.map((box) => [box.id, box.width, box.height]),
    [
      ["choice-1", 260, 200],
      ["prototype-a", 2 * VARIANT_WIDTH + BESIDE, 150 + BELOW + 420],
    ],
  );
  assert.deepEqual(
    laid.arrows.map((arrow) => `${arrow.source}>${arrow.target}`),
    ["choice-1>prototype-a"],
  );
  // One moved: it is placed where it is, and its arrow stays its own.
  const moved = forLayout(
    boxes.map((box) =>
      box.id === "prototype-a~B" ? { ...box, place: { x: 0, y: 0 } } : box,
    ),
    arrows,
  );
  assert.deepEqual(
    moved.boxes.map((box) => box.id),
    ["choice-1", "prototype-a", "prototype-a~B"],
  );
  assert.deepEqual(
    moved.arrows.map((arrow) => arrow.target),
    ["prototype-a", "prototype-a~B"],
  );
  // Hung side by side under the card.
  const card = { position: { x: 100, y: 50 }, height: 150 };
  assert.deepEqual(hangingPlace(prototype(), "B", card), {
    x: 100 + VARIANT_WIDTH + BESIDE,
    y: 50 + 150 + BELOW,
  });
  assert.equal(variantCardId("prototype-a", "B"), "prototype-a~B");
});
