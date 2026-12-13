import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { pageOf } from "../src/extensions/explorations/board/drawing-html-page.ts";

// A sketch's sealed frame gets Tailwind from Kobble's own address, never
// from the internet.
test("the frame loads Tailwind from Kobble and from nowhere outside", () => {
  const page = pageOf(
    '<div class="p-2" data-open="x">hi</div>',
    "http://localhost:4300/assets/browser-abc.js",
  );
  const sources = [...page.matchAll(/<script[^>]*\ssrc="([^"]*)"/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(sources, ["http://localhost:4300/assets/browser-abc.js"]);
  assert.ok(!/cdn|jsdelivr|unpkg/i.test(page));
});

test("the page bundles the script and the frame stays sealed", () => {
  const source = readFileSync(
    new URL(
      "../src/extensions/explorations/board/drawing-html.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(source, /from "@tailwindcss\/browser\?url"/);
  assert.match(source, /sandbox="allow-scripts"/);
  assert.ok(!source.includes("https://"));
});
