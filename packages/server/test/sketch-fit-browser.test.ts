import assert from "node:assert/strict";
import { test } from "node:test";
import type { Page } from "playwright-core";

import {
  HTML_FRAME_WIDTH,
  pictureDocument,
  sketchCardWidth,
} from "@software-factory/core";

import { browserOr } from "./sketch-browser.ts";

// A sketch in a real browser, as the hand-off's picture draws it (the board's
// frame follows the same rules): only a browser lays words out, so only it
// shows whether one is split, cut or covered (card #846).

// Words drawn on more than one line, and how far the content reaches past the
// page's own width.
const MEASURE = `(() => {
  const split = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (node.parentElement.closest("script,style")) continue;
    for (const word of node.data.matchAll(/\\S+/g)) {
      const range = document.createRange();
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
      if (tops.size > 1) split.push(word[0]);
    }
  }
  const right = Math.max(0, ...[...document.body.querySelectorAll("*")].map((e) => e.getBoundingClientRect().right));
  return { split, right, width: document.body.getBoundingClientRect().width };
})()`;

type Measured = { split: string[]; right: number; width: number };

const box = (words: string) =>
  `<div style="flex:1;min-width:0;border:1px solid #ccc;padding:6px">${words}</div>`;
const row = (words: string[]) =>
  `<div style="display:flex;gap:8px">${words.map(box).join("")}</div>`;

test("in a browser, a sketch is as wide as it needs, with no word split, cut or covered", async (t) => {
  const browser = await browserOr(t);
  if (!browser) return;
  try {
    // A new page each time: a page keeps the script policy of its first
    // document, and each document has its own.
    let page: Page;
    const open = async (html: string) => {
      page = await browser.newPage({
        viewport: { width: HTML_FRAME_WIDTH, height: 100 },
      });
      await page.setContent(pictureDocument(html));
      return await page.evaluate<Measured>(MEASURE);
    };

    await t.test("a row of boxes grows the card", async () => {
      const got = await open(
        row([
          "Recording",
          "Transcription",
          "Understanding",
          "Suggestions",
          "Confirmation",
          "Learnings",
        ]),
      );
      assert.deepEqual(got.split, []);
      assert.ok(got.width > HTML_FRAME_WIDTH, `grown: ${String(got.width)}`);
      assert.ok(got.right <= got.width, "nothing cut at the right");
    });

    await t.test("the picture takes the same steps as the board", async () => {
      for (const wide of [440, 500, 560, 700]) {
        const got = await open(`<div style="width:${String(wide)}px">x</div>`);
        // The sketch's padding on both sides, and the card's around it.
        assert.equal(got.width, sketchCardWidth(wide + 24) - 26);
      }
    });

    await t.test("a small thing stays small", async () => {
      const got = await open("<p>Saved</p>");
      assert.equal(got.width, HTML_FRAME_WIDTH);
    });

    await t.test(
      "a very long address breaks instead of shrinking the sketch",
      async () => {
        const got = await open(
          row([`https://example.com/${"a".repeat(200)}`, "Open"]),
        );
        assert.equal(got.width, HTML_FRAME_WIDTH);
        assert.ok(got.right <= got.width);
        // Not scaled down: the sketch's row is still the body's own.
        assert.equal(
          await page.evaluate("document.body.firstElementChild.style.cssText"),
          "display: flex; gap: 8px;",
        );
      },
    );

    await t.test("a smallest width a class sets stays", async () => {
      await open(
        `<style>.real{min-width:300px}</style><div style="display:flex"><div id="real" class="real">A</div></div>`,
      );
      const real = await page.evaluate<number>(
        `document.getElementById("real").getBoundingClientRect().width`,
      );
      assert.ok(real >= 300, `real stays: ${String(real)}`);
    });

    await t.test("a sketch wider than the widest card is scaled", async () => {
      await open(`<div style="width:1400px">wide</div>`);
      const got = await page.evaluate(
        "[document.body.scrollWidth, document.body.clientWidth]",
      );
      const [scroll, client] = got as [number, number];
      assert.equal(client, 840 - 26);
      assert.ok(scroll <= client, "and does not scroll");
    });

    await t.test("the picture is as wide as the card it grew to", async () => {
      await open(`<div style="width:700px">wide</div>`);
      const shot = await page.screenshot({ fullPage: true });
      assert.equal(shot.readUInt32BE(16), 840 - 26);
    });
  } finally {
    await browser.close();
  }
});
