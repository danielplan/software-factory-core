import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  linesOfSection,
  notProvenFor,
  notProvenIn,
} from "../src/extensions/factory/builder/not-proven.ts";
import {
  markComment,
  notProvenMark,
  stripMarker,
} from "../src/extensions/factory/builder/protocol.ts";

// The lines a check or a builder wrote under "Not proven" ride on the
// card's review-ready note, so Review can show them and Merge can ask.

function copyWith(name: string | null, text = ""): string {
  const copy = mkdtempSync(join(tmpdir(), "not-proven-"));
  if (name !== null) {
    const runs = join(copy, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(join(runs, name), text);
  }
  return copy;
}

test("a list gives its items, a paragraph its text, and 'none' nothing", () => {
  assert.deepEqual(linesOfSection("- A\n- B wraps\n  here\n* C"), [
    "A",
    "B wraps here",
    "C",
  ]);
  assert.deepEqual(linesOfSection("No new data was seen."), [
    "No new data was seen.",
  ]);
  assert.deepEqual(linesOfSection("None."), []);
  assert.deepEqual(linesOfSection("- Nothing"), []);
});

test("the run file and the description both count, without repeats", () => {
  const run = "## Result\n\n### Not proven\n\n- Data changing on screen.\n";
  const description =
    "## Card\n\n### Not proven\n\n- Data changing on screen.\n- Phone width.\n\n### Later\n\n- x";
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", run), 7, description),
    ["Data changing on screen.", "Phone width."],
  );
});

test("no run file, another card's file, no section or an empty one", () => {
  assert.deepEqual(notProvenFor(copyWith(null), 7, "Built."), []);
  assert.deepEqual(
    notProvenFor(copyWith("issue-8-x.md", "### Not proven\n\n- A"), 7, ""),
    [],
  );
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", "## Result\n\nHolds up.\n"), 7, ""),
    [],
  );
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", "### Not proven\n"), 7, ""),
    ["It does not say what was not proven."],
  );
  assert.deepEqual(
    notProvenFor(copyWith("issue-7-x.md", "### Not proven\n\nNone.\n"), 7, ""),
    [],
  );
});

test("the mark rides on a review-ready note and is hidden from its text", () => {
  const lines = ["Data changing, 100% sure?", "Phone: <width>"];
  const body = markComment(
    `Built.\n\n${notProvenMark(lines)}`,
    "review-ready",
  );
  assert.equal(stripMarker(body), "Built.");
  const message = (text: string) => ({
    author: "factory",
    body: text,
    at: "2026-01-01",
    where: "card" as const,
  });
  assert.deepEqual(notProvenIn([message(body)]), lines);
  assert.deepEqual(
    notProvenIn([message(body), message(markComment("Built.", "review-ready"))]),
    [],
  );
  assert.deepEqual(notProvenIn([message("A person's words")]), []);
  assert.deepEqual(
    notProvenIn([message(markComment(notProvenMark(["x"]), "blocked"))]),
    [],
  );
});
