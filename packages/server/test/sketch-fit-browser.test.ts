import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { Browser, Page } from "playwright-core";

import {
  HTML_FRAME_WIDTH,
  pictureDocument,
  sketchCardWidth,
} from "@software-factory/core";

// A sketch in a real browser, as the hand-off's picture draws it (the board's
// frame follows the same rules): only a browser lays words out, so only it
// shows whether one is split, cut or covered (card #846).

// The computer's Chrome, else Playwright's browser; none: the test is skipped.
async function browserOr(t: TestContext): Promise<Browser | null> {
  const { chromium } = await import("playwright-core");
  for (const channel of ["chrome", undefined])
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {
      // Try the next one.
    }
  t.skip("no browser on this computer");
  return null;
}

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
      "a label longer than its box is one line above it",
      async () => {
        await open(
          `<div style="display:flex"><div>Before</div><div id="new" data-new="New: the whole recording learnings" style="width:40px">A</div></div>`,
        );
        const got = await page.evaluate(`(() => {
        const el = document.getElementById("new");
        const label = getComputedStyle(el, "::after");
        return {
          top: parseFloat(label.top), height: parseFloat(label.height),
          room: parseFloat(getComputedStyle(el).marginTop),
          reach: el.getBoundingClientRect().left + parseFloat(label.left) + parseFloat(label.width),
          width: document.body.getBoundingClientRect().width,
        };
      })()`);
        const label = got as Record<
          "top" | "height" | "room" | "reach" | "width",
          number
        >;
        assert.ok(label.height < 20, "one line");
        assert.ok(label.top + label.height <= 0, "wholly above its outline");
        assert.ok(label.room >= label.height, "with room for it");
        assert.ok(label.reach <= label.width, "not cut at the edge");
      },
    );

    await t.test(
      "labels of small neighbours do not cover each other",
      async () => {
        await open(
          `<span id="a" data-new="New: record the learnings">A</span> <span id="b" data-open="Which day comes first?">B</span>`,
        );
        const [first, second] = await page.evaluate<[number, number][]>(
          `["a", "b"].map((id) => {
          const el = document.getElementById(id);
          const label = getComputedStyle(el, "::after");
          const left = el.getBoundingClientRect().left + parseFloat(label.left);
          return [left, left + parseFloat(label.width) + parseFloat(label.paddingLeft) * 2];
        })`,
        );
        assert.ok((first?.[1] ?? 0) <= (second?.[0] ?? 0), "side by side");
      },
    );

    await t.test("a sketch wider than the widest card is scaled", async () => {
      await open(`<div style="width:1400px">wide</div>`);
      const got = await page.evaluate(
        "[document.body.scrollWidth, document.body.clientWidth]",
      );
      const [scroll, client] = got as [number, number];
      assert.equal(client, 840 - 26);
      assert.ok(scroll <= client, "and does not scroll");
    });

    await t.test(
      "one very long address does not make the card endless",
      async () => {
        const got = await open(
          row([`https://example.com/${"a".repeat(300)}`, "Open"]),
        );
        assert.ok(got.width <= 840 - 26);
      },
    );

    await t.test("the picture is as wide as the card it grew to", async () => {
      await open(`<div style="width:700px">wide</div>`);
      const shot = await page.screenshot({ fullPage: true });
      assert.equal(shot.readUInt32BE(16), 840 - 26);
    });
  } finally {
    await browser.close();
  }
});
