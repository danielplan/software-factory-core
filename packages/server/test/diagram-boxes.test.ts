import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";
import { EMPTY_CARD } from "../src/extensions/explorations/card.ts";
import { withPicture } from "../src/extensions/explorations/card-pictures.ts";
import {
  boxesIn,
  MOST_DIAGRAM_BOXES,
} from "../src/extensions/explorations/diagram-boxes.ts";

// A diagram has at most a dozen boxes, so it reads whole on the board and
// in the spec: a bigger one is refused, and the kobold splits it.

// A flowchart of n boxes in a row.
const row = (n: number) =>
  [
    "flowchart TD",
    ...Array.from(
      { length: n - 1 },
      (_, i) => `  b${String(i)}[Step ${String(i)}] --> b${String(i + 1)}`,
    ),
  ].join("\n");

test("a flowchart's boxes are counted once each, whatever their shape and labels", () => {
  const text = [
    "flowchart TD",
    "  %% a comment --> X",
    '  subgraph Home["Home page (what it shows)"]',
    "    direction LR",
    '    A["Greeting (name, date)"] -->|reads| B(Profile)',
    "    B -- yes, if set --> C{Has orders?}",
    "    C -.-> D[(Orders)] & E((Badge))",
    "    F>Banner] --- A",
    "  end",
    "  G:::open ==> H@{ shape: rect }",
    "  A --> G; H --> I",
    "  classDef open fill:#fff",
    "  class G open",
    "  style A stroke:#000",
  ].join("\n");
  assert.equal(boxesIn(text), 9);
  assert.equal(boxesIn("graph LR\n  A --> B --> C\n  B --> A"), 3);
  assert.equal(boxesIn("flowchart TD\n  only[One box]"), 1);
});

test("other kinds count their boxes too, and an unknown kind counts none", () => {
  assert.equal(
    boxesIn(
      "stateDiagram-v2\n  [*] --> Draft\n  Draft --> Sent : send\n  state Paid\n  Sent --> [*]",
    ),
    3,
  );
  assert.equal(
    boxesIn(
      "sequenceDiagram\n  participant P as Page\n  P->>Server: ask\n  Server-->>P: answer\n  Note right of P: waits",
    ),
    2,
  );
  assert.equal(
    boxesIn(
      "erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  ORDER {\n    string id\n  }\n  ITEM {\n  }",
    ),
    3,
  );
  assert.equal(boxesIn("mindmap\n  root\n    a\n    b"), 3);
  assert.equal(boxesIn("journey\n  title Day\n  section Morning"), 0);
});

test("a board diagram over the most is refused with what to do; one at the most is drawn", () => {
  const board = { things: [], links: [] } as unknown as Board;
  const ok = applyAct(
    board,
    { act: "diagram", title: "Flow", diagram: row(MOST_DIAGRAM_BOXES) },
    "kobold",
  );
  assert.equal(ok.board.things.length, 1);
  assert.throws(
    () =>
      applyAct(
        board,
        {
          act: "diagram",
          title: "Flow",
          diagram: row(MOST_DIAGRAM_BOXES + 1),
        },
        "kobold",
      ),
    /13 boxes.*at most 12.*Split it into two diagrams/,
  );
  const id = ok.board.things[0]?.id ?? "";
  assert.throws(
    () =>
      applyAct(
        ok.board,
        { act: "change", id, diagram: row(MOST_DIAGRAM_BOXES + 3) },
        "kobold",
      ),
    /Split it/,
  );
});

test("a plan card's picture over the most is refused too", () => {
  assert.throws(
    () => withPicture(EMPTY_CARD, "tech", "Parts", row(MOST_DIAGRAM_BOXES + 1)),
    /Split it/,
  );
});
