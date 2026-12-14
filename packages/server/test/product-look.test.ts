import assert from "node:assert/strict";
import { test } from "node:test";

import { drawingSchema } from "@software-factory/core";

import { tokensIn } from "../src/extensions/explorations/product-look.ts";

// The look of the product sketches are drawn in: its theme's tokens, the
// light ones in :root first, its font and corners from @theme; nothing
// that could end the rule or load a file.

test("a product's theme tokens are read from :root, then @theme, light before dark", () => {
  const look = tokensIn(`
    @import "tailwindcss";
    :root {
      --brand: #3156d8; /* the brand blue */
      --primary: var(--brand);
      --radius: 0.625rem;
      --picture: url(evil.png);
      --odd: <b>;
    }
    .dark { --primary: #000; }
    @theme inline {
      --font-sans: 'Inter Variable', system-ui, sans-serif;
      --primary: #fff;
    }
  `);
  assert.deepEqual(look, {
    "--brand": "#3156d8",
    "--primary": "var(--brand)",
    "--radius": "0.625rem",
    "--font-sans": "Inter Variable, system-ui, sans-serif",
  });
});

test("a theme without tokens gives no look: the sketch keeps the board's own", () => {
  assert.deepEqual(tokensIn("body { margin: 0; }"), {});
});

test("a font named in quote marks keeps its font, the quote marks taken off, and fits the board", () => {
  const look = tokensIn(`
    :root {
      --font-body: "Inter Variable", sans-serif;
      --font-name: 'Fira Code', monospace;
    }
  `);
  assert.deepEqual(look, {
    "--font-body": "Inter Variable, sans-serif",
    "--font-name": "Fira Code, monospace",
  });
  const drawn = drawingSchema.safeParse({
    form: "html",
    html: "<p>Hi</p>",
    tokens: look,
  });
  assert.ok(drawn.success, drawn.error?.message);
});

test("every token kept fits the board: a name or value it would refuse is left out", () => {
  const look = tokensIn(`
    :root {
      --Brand: #123456;
      --long: ${"a".repeat(81)};
      --back: a\\b;
      --ok: #fff;
    }
  `);
  assert.deepEqual(look, { "--ok": "#fff" });
});
