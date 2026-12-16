import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { doodleGuides } from "../src/extensions/explorations/turn-prompt.ts";

// Card #642: a technical idea from the team is a clue to a problem, and
// Doodle asks about the how only when a person would notice the answer. It
// is a guide of its own (the main one is over its limit and may not grow).

const raw = readFileSync(
  join(guidesFolder, "exploration-technical-ideas.md"),
  "utf8",
);
const text = raw.replace(/\s+/g, " ");

test("Doodle reads the technical ideas guide at every turn, in under 200 words", () => {
  assert.ok(doodleGuides().includes(raw));
  const words = raw.split(/\s+/).filter(Boolean).length;
  assert.ok(words < 200, `${String(words)} words`);
  assert.ok(raw.split("\n").every((line) => line.length <= 300));
});

test("a technical idea is a clue: look in the code or ask what they see, say what it would and wouldn't fix, never only the own setting", () => {
  assert.match(text, /\*\*A technical idea is a clue to a problem\.\*\*/);
  assert.match(text, /Look in the code for what is going wrong/);
  assert.match(text, /when that stays unclear, ask what they see/);
  assert.match(text, /what the idea would fix, what it wouldn't/);
  assert.match(text, /whether something works better and why/);
  assert.match(text, /Never answer only with your own preferred setting/);
});

test("no technical quiz: a technical question only when a person would notice, described as that difference", () => {
  assert.match(text, /\*\*No technical quiz\.\*\*/);
  assert.match(
    text,
    /only when the answer changes something the person would notice/,
  );
  assert.match(text, /describe that difference, not the code/);
  assert.match(text, /The rest you settle yourself and note on the plan/);
});
