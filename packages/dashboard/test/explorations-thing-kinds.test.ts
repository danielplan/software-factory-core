import assert from "node:assert/strict";
import { test } from "node:test";

import { thingSchema } from "../../core/src/kobble/schemas.ts";
import { explorationsViewSchema } from "../src/api/schemas/explorations.ts";

// The Explorations list reads every kind of thing a board keeps: a factory's
// list went unreadable ("The explorations cannot be read") once one board
// had a link on it, a kind the list did not know.
test("the explorations list reads a row with every kind of board thing", () => {
  const kinds = thingSchema.options.map((one) => one.shape.kind.value);
  assert.ok(kinds.includes("link") && kinds.includes("sketch"));
  const things = explorationsViewSchema.shape.exploring.element.shape.things;
  const read = things.safeParse(
    kinds.map((kind, at) => ({
      id: `${kind}-${String(at)}`,
      kind,
      agreed: false,
      label: kind,
    })),
  );
  assert.equal(read.success, true, JSON.stringify(read.error?.issues));
});
