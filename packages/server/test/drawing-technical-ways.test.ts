import assert from "node:assert/strict";
import { test } from "node:test";

import { waysWaiting } from "../src/extensions/explorations/drawings.ts";
import { drawing } from "./drawing-ways-helpers.ts";

// Card #621: technical ways (a pipeline, a data model, where the AI sits)
// stand beside the ways a person sees, and each set is picked on its own.

test("each set of ways waits for its own pick: one way of each kind is not a pair", () => {
  const board = (...things: unknown[]) => ({ things, links: [] }) as never;
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-1", { way: "A" }),
        drawing("drawing-2", { way: "A", technical: true }),
      ),
    ),
    null,
  );
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-1", { way: "A", reaction: "yes" }),
        drawing("drawing-2", { way: "A", technical: true }),
        drawing("drawing-3", { way: "B", technical: true }),
      ),
    ),
    "the technical ways side by side",
  );
});
