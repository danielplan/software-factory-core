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

    // Where every label drawn above its box is, and the sketch's width.
    const labels = () =>
      page.evaluate<{
        width: number;
        boxes: { left: number; right: number }[];
      }>(`({
        width: document.body.getBoundingClientRect().width,
        boxes: [...document.querySelectorAll("[data-new],[data-open]")].map((el) => {
          const label = getComputedStyle(el, "::after");
          const size = (name) => parseFloat(label[name]);
          const left = el.getBoundingClientRect().left + el.clientLeft + size("left");
          return { left, right: left + size("width") + size("paddingLeft") + size("paddingRight") };
        }),
      })`);

    await t.test(
      "a label on a narrow box at the right edge is whole",
      async () => {
        await open(
          `<div style="display:flex;gap:8px"><div style="flex:1">Delivery address and day</div><div data-new="New: change the delivery day" style="width:34px;border:1px solid #ccc">Day</div></div>`,
        );
        const { width, boxes } = await labels();
        assert.ok((boxes[0]?.right ?? width + 1) <= width);
      },
    );

    await t.test(
      "labels of two narrow boxes side by side stay apart",
      async () => {
        await open(
          `<div style="display:flex;gap:8px"><div data-new="New: remember the basket for a month" style="width:60px">A</div><div data-open="Which reminder do we send first?" style="width:60px">B</div></div>`,
        );
        const [first, second] = (await labels()).boxes;
        assert.ok((first?.right ?? 1) <= (second?.left ?? 0));
      },
    );

    await t.test(
      "a marked table cell or row holds its label, over no row",
      async () => {
        await open(
          `<table><tr><td>Standard delivery</td><td>Free</td></tr><tr><td data-new="New: evening slot">Evening</td><td>3 euro</td></tr><tr data-open="Which days?"><td>Weekend</td><td>5 euro</td></tr></table>`,
        );
        const got = await page.evaluate<string[]>(`[
        ["td[data-new]", "::after"], ["td[data-new]", "::before"],
        ["tr[data-open]", "::after"], ["tr[data-open] td", "::before"],
      ].map(([one, part]) => getComputedStyle(document.querySelector(one), part).content)`);
        assert.deepEqual(got, [
          "none",
          '"New: evening slot"',
          "none",
          '"Which days?"',
        ]);
      },
    );

    await t.test("a marked step stays in line with the others", async () => {
      await open(
        `<div style="display:flex;gap:6px"><div>One</div><div data-new="New: two">Two</div><div>Three</div></div>`,
      );
      const got = await page.evaluate<string[]>(
        `[...document.body.firstElementChild.children].map((e) => { const r = e.getBoundingClientRect(); return r.top + " " + r.height; })`,
      );
      assert.equal(new Set(got).size, 1, got.join(", "));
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

    await t.test(
      "a smallest width a class sets stays; an undone zero gives way to the label",
      async () => {
        await open(
          `<style>.real{min-width:300px}.zero{min-width:0;width:30px}</style><div style="display:flex"><div id="real" class="real" data-new="New">A</div><div id="zero" class="zero" data-new="New: the whole label">B</div></div>`,
        );
        const [real, zero] = await page.evaluate<number[]>(
          `["real", "zero"].map((id) => document.getElementById(id).getBoundingClientRect().width)`,
        );
        assert.ok((real ?? 0) >= 300, `real stays: ${String(real)}`);
        assert.ok((zero ?? 0) > 80, `as wide as its label: ${String(zero)}`);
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

    await t.test("the picture is as wide as the card it grew to", async () => {
      await open(`<div style="width:700px">wide</div>`);
      const shot = await page.screenshot({ fullPage: true });
      assert.equal(shot.readUInt32BE(16), 840 - 26);
    });
  } finally {
    await browser.close();
  }
});
