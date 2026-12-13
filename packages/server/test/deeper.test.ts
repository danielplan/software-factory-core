import assert from "node:assert/strict";
import { test } from "node:test";

import { keptIn } from "../src/extensions/explorations/deeper.ts";
import type { Made } from "../src/extensions/explorations/versions.ts";

// The team picked a variant: it stays as the baseline and the others go.

const made = {
  id: "prototype-a",
  kind: "prototype",
  key: "A",
  name: "Feedback",
  variants: [
    { key: "A", name: "A form", difference: "fields" },
    { key: "B", name: "One inbox", difference: "all in one" },
    { key: "C", name: "Tell the kobold", difference: "a chat" },
  ],
} as unknown as Made;

test("a picked variant is the prototype's baseline and the others go", () => {
  const kept = keptIn(made, "b");
  assert.deepEqual(
    kept.made.variants?.map((one) => one.key),
    ["B"],
  );
  assert.equal(kept.made.variant, "B");
  assert.deepEqual(kept.gone, ["A", "C"]);
});

test("an unknown variant is refused", () => {
  assert.throws(() => keptIn(made, "Z"), /no variant Z/);
});
