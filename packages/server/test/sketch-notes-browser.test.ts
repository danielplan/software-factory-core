import assert from "node:assert/strict";
import { test } from "node:test";

import { HTML_FRAME_WIDTH, pictureDocument } from "@software-factory/core";

import { browserOr } from "./sketch-browser.ts";

// Doodle's notes in a real browser, as the hand-off's picture draws them (the
// board's frame runs the same functions): only a browser knows where the words
// are, so only it shows that a tag covers none (card #848).

// The lines, the tags' words, and the words of the sketch a tag lies over.
const MEASURE = `(() => {
  const root = document.querySelector("doodle-notes")?.shadowRoot;
  if (!root) return { lines: 0, tags: [], covered: [], dashed: false };
  const tags = [...root.querySelectorAll(".tag")];
  const covered = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.data.trim() || node.parentElement.closest("script,style")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const word of range.getClientRects())
      for (const tag of tags) {
        const box = tag.getBoundingClientRect();
        if (box.left < word.right && box.right > word.left && box.top < word.bottom && box.bottom > word.top)
          covered.push(node.data.trim());
      }
  }
  const line = root.querySelector(".lines path");
  return {
    lines: root.querySelectorAll(".lines path").length,
    tags: tags.map((tag) => tag.textContent),
    covered,
    dashed: getComputedStyle(line).strokeDasharray !== "none",
  };
})()`;

type Notes = {
  lines: number;
  tags: string[];
  covered: string[];
  dashed: boolean;
};

test("in a browser, Doodle's notes mark the new part and its tag covers no words", async (t) => {
  const browser = await browserOr(t);
  if (!browser) return;
  const open = async (html: string) => {
    const page = await browser.newPage({
      viewport: { width: HTML_FRAME_WIDTH, height: 100 },
    });
    await page.setContent(pictureDocument(html));
    return await page.evaluate<Notes>(MEASURE);
  };
  try {
    await t.test("a chip right under a line of text", async () => {
      const got = await open(
        `<p style="margin:0">Your orders from the last thirty days</p><span data-new="Kind chip">Pickup</span>`,
      );
      assert.equal(got.lines, 1);
      assert.deepEqual(got.tags, ["New: Kind chip"]);
      assert.deepEqual(got.covered, []);
      assert.ok(!got.dashed, "finished, with nothing drawn step by step");
    });

    await t.test("a list right under a title", async () => {
      const got = await open(
        `<h3 style="margin:0">Your basket</h3><ul data-new="Item list" style="margin:0"><li>Oat milk</li><li>Sourdough</li></ul>`,
      );
      assert.deepEqual(got.covered, []);
    });

    await t.test(
      "the same part three times: three lines, one tag",
      async () => {
        const chip = `<div style="margin:12px 0"><span data-new="Kind chip">Pickup</span> 2 items</div>`;
        const got = await open(chip.repeat(3));
        assert.equal(got.lines, 3);
        assert.deepEqual(got.tags, ["New: Kind chip"]);
        assert.deepEqual(got.covered, []);
      },
    );

    await t.test("an open spot has a question mark in its tag", async () => {
      const got = await open(
        `<p data-open="Delivery day">Arrives on a day still to choose</p>`,
      );
      assert.deepEqual(got.tags, ["? Delivery day"]);
    });

    await t.test('an older mark that says "New:" says it once', async () => {
      const got = await open(`<p data-new="New: evening slot">Evening</p>`);
      assert.deepEqual(got.tags, ["New: evening slot"]);
    });

    await t.test("a sketch with no marks has no notes", async () => {
      const got = await open("<p>Saved</p>");
      assert.equal(got.lines, 0);
    });
  } finally {
    await browser.close();
  }
});
