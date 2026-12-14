import assert from "node:assert/strict";
import { test } from "node:test";

import { drawingSchema } from "@software-factory/core";

import { drawnLikeTheProduct } from "../src/extensions/explorations/talk-things.ts";

// The last gate before a drawing in HTML is saved: whatever read the
// product's look, the board takes the tokens it keeps (card #517).

const html = {
  act: "drawing" as const,
  title: "Order",
  drawing: { form: "html" as const, html: "<b>x</b>" },
};

test("a drawing in HTML keeps only tokens the board takes, however the look was read", () => {
  const made = drawnLikeTheProduct(html, {
    "--font-body": '"Inter Variable", sans-serif',
    "--font-name": "'Fira Code', monospace",
    "--brand": "#0a7",
    "--semi": "red; } body { display: none",
    "--open": "{",
    "--tag": "<b>",
    "--picture": "url(evil.png)",
    "--back": "a\\b",
    "--long": "a".repeat(81),
    Bad: "#fff",
  });
  const drawing = "drawing" in made ? made.drawing : undefined;
  assert.deepEqual(drawing?.form === "html" && drawing.tokens, {
    "--font-body": "Inter Variable, sans-serif",
    "--font-name": "Fira Code, monospace",
    "--brand": "#0a7",
  });
  assert.ok(drawingSchema.safeParse(drawing).success);
});

test("tokens a drawing came with are gated too when the product has no look", () => {
  const made = drawnLikeTheProduct(
    {
      ...html,
      drawing: { ...html.drawing, tokens: { "--font": '"Inter", serif' } },
    },
    {},
  );
  const drawing = "drawing" in made ? made.drawing : undefined;
  assert.deepEqual(drawing?.form === "html" && drawing.tokens, {
    "--font": "Inter, serif",
  });
});
