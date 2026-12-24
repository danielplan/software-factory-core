import assert from "node:assert/strict";
import { test } from "node:test";

import { described } from "../src/extensions/factory/builder/description.ts";
import type { Picture } from "../src/extensions/factory/builder/pictures.ts";

// What a pull request says: what was built, what changed on screen, the
// proof, and whatever picture is left, folded away.

const link = (path: string) => `https://example.test/${path}`;

const picture = (
  path: string,
  kind: Picture["kind"],
  group?: string,
): Picture => ({
  path,
  kind,
  caption: `The ${path.replace(".png", "")} screen`,
  ...(group ? { group } : {}),
});

const images = (text: string) =>
  [...text.matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)].map((found) => found[1]);

test("a changed screen is shown before and after side by side, a new one alone, a flow step by step", () => {
  const body = described({
    text: "Built it.",
    pictures: [
      picture("old.png", "before", "board"),
      picture("new.png", "after", "board"),
      picture("fresh.png", "after"),
      picture("one.png", "step", "adding"),
      picture("two.png", "step", "adding"),
    ],
    proof: [],
    more: [],
    link,
  });
  assert.ok(body.startsWith("Built it.\n\n## What changed on screen\n\n"));
  assert.ok(
    body.includes(
      "| Before | After |\n| --- | --- |\n| ![Before: The old screen](https://example.test/old.png) | ![After: The new screen](https://example.test/new.png) |\n| The old screen | The new screen |",
    ),
  );
  assert.ok(
    body.includes(
      "![The fresh screen](https://example.test/fresh.png)\n\nThe fresh screen",
    ),
  );
  assert.ok(
    body.includes(
      "1. The one screen\n\n   ![The one screen](https://example.test/one.png)\n\n2. The two screen",
    ),
  );
  assert.ok(!body.includes("## Proof"));
  assert.ok(!body.includes("<details>"));
});

test("a list goes on past item nine, each picture inside its item", () => {
  const body = described({
    text: "Built it.",
    pictures: Array.from({ length: 10 }, (_, at) =>
      picture(`${String(at + 1)}.png`, "step", "long"),
    ),
    proof: [],
    more: [],
    link,
  });
  assert.ok(body.includes("10. The 10 screen\n\n    ![The 10 screen]"), body);
});

test("a before picture that could not be taken leaves the after picture alone", () => {
  const body = described({
    text: "Built it.",
    pictures: [picture("new.png", "after", "board")],
    proof: [],
    more: [],
    link,
  });
  assert.ok(!body.includes("| Before |"));
  assert.ok(body.includes("![The new screen](https://example.test/new.png)"));
});

test("the proof shows each promise with its verdict, what was seen and its pictures; leftovers are folded; no picture twice", () => {
  const body = described({
    text: "Built it.\n\n![again](https://example.test/new.png)",
    pictures: [picture("new.png", "after")],
    proof: [
      {
        promise: "It greets.",
        verdict: "proven",
        saw: "A greeting.",
        screenshots: ["new.png", "seen.png"],
      },
      {
        promise: "It waves.",
        verdict: "not-proven",
        why: "No hand.",
        screenshots: ["seen.png"],
      },
    ],
    more: ["new.png", "seen.png", "other.png"],
    link,
  });
  assert.deepEqual(images(body), [
    "https://example.test/new.png",
    "https://example.test/seen.png",
    "https://example.test/other.png",
  ]);
  assert.ok(
    body.includes("1. **It greets.**\n   Proven. Seen: A greeting."),
    body,
  );
  assert.ok(body.includes("2. **It waves.**\n   Not proven: No hand."));
  assert.ok(body.includes("<details>\n<summary>More pictures (1)</summary>"));
  assert.ok(body.includes("![Picture 1](https://example.test/other.png)"));
});

test("the same picture under another name is not shown again", () => {
  const body = described({
    text: "Built it.",
    pictures: [picture("new.png", "after")],
    proof: [
      {
        promise: "It greets.",
        verdict: "proven",
        screenshots: ["copy.png"],
      },
    ],
    more: ["again.png", "other.png"],
    link,
    same: (path) => (path === "other.png" ? path : "one"),
  });
  assert.deepEqual(images(body), [
    "https://example.test/new.png",
    "https://example.test/other.png",
  ]);
});

test("a picture the words link at an earlier commit is not shown twice, on either code host", () => {
  const words = [
    "![a](https://github.com/o/r/blob/abc/new.png?raw=true)",
    "![b](/local/file?branch=abc&path=runs%2Fleft.png)",
  ].join("\n\n");
  const body = described({
    text: `Built it.\n\n${words}`,
    pictures: [picture("new.png", "after")],
    proof: [],
    more: ["new.png", "runs/left.png"],
    link,
  });
  assert.deepEqual(images(body), [
    "/local/file?branch=abc&path=runs%2Fleft.png",
    "https://example.test/new.png",
  ]);
  assert.ok(!body.includes("<details>"));
});

test("a change with nothing to see has no picture section", () => {
  const body = described({
    text: "Built it.",
    pictures: [],
    proof: [],
    more: [],
    link,
  });
  assert.equal(body, "Built it.");
});

test("a caption cannot break the table", () => {
  const body = described({
    text: "x",
    pictures: [
      { ...picture("a.png", "before", "g"), caption: "one | two\nthree" },
      { ...picture("b.png", "after", "g"), caption: "one | two\nthree" },
    ],
    proof: [],
    more: [],
    link,
  });
  assert.ok(body.includes("\n\none \\| two three"), body);
});
