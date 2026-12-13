import assert from "node:assert/strict";
import { test } from "node:test";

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
    "--font-sans": "'Inter Variable', system-ui, sans-serif",
  });
});

test("a theme without tokens gives no look: the sketch keeps the board's own", () => {
  assert.deepEqual(tokensIn("body { margin: 0; }"), {});
});
