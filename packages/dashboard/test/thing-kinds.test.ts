import assert from "node:assert/strict";
import { test } from "node:test";

import { thingSchema } from "../../core/src/kobble/schemas.ts";
import { thingKindSchema } from "../src/api/schemas/explorations.ts";

// The Explorations list reads every kind of thing core's board can hold;
// a Goal card once made the whole page "cannot be read".

test("the explorations list knows every kind of thing on a board", () => {
  for (const option of thingSchema.options) {
    const kind = option.shape.kind.value;
    assert.ok(thingKindSchema.safeParse(kind).success, `unknown kind ${kind}`);
  }
});
