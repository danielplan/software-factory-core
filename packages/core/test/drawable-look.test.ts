import assert from "node:assert/strict";
import { test } from "node:test";

import {
  drawableLook,
  drawableLookValue,
  drawingSchema,
} from "../src/kobble/drawing.ts";

// What a drawing may keep of a product's look: one gate for whoever reads a
// theme, so a token the board refuses never reaches a drawing.

test("quote marks come off a font's name; the font stays", () => {
  assert.equal(
    drawableLookValue("--font-body", `"Inter Variable", sans-serif`),
    "Inter Variable, sans-serif",
  );
  assert.equal(
    drawableLookValue("--font-name", `'Fira Code', monospace`),
    "Fira Code, monospace",
  );
});

test("what still does not fit is left out", () => {
  for (const value of ["a; b", "{", "}", "<b>", "a\\b", "a\nb", "url(x.png)"])
    assert.equal(drawableLookValue("--x", value), null, value);
  assert.equal(drawableLookValue("--x", "a".repeat(81)), null);
  assert.equal(drawableLookValue("--x", `""`), null);
  assert.equal(drawableLookValue("Bad", "#fff"), null);
});

test("a look through the gate is always one the board's schema takes", () => {
  const look = drawableLook({
    "--font": `"Inter", 'Fira Code'`,
    "--ok": "#fff",
    "--bad": "red; }",
  });
  assert.deepEqual(look, { "--font": "Inter, Fira Code", "--ok": "#fff" });
  assert.ok(
    drawingSchema.safeParse({ form: "html", html: "<p>x</p>", tokens: look })
      .success,
  );
});
