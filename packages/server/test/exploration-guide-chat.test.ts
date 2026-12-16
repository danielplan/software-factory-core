import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

const guide = (name: string) => readFileSync(join(guidesFolder, name), "utf8");

// Card #625: what going through a real chat showed Doodle doing wrong.
// Card #642: the question is the last thing, and a technical idea is a clue.

test("Doodle thinks first and asks last, ends every turn with words or a question and writes nothing after it, checks the page before saying done, and says big changes back", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /\*\*Think and explain first, ask last:\*\*/);
  assert.match(coach, /If the box refuses it, ask in plain words/);
  assert.match(coach, /\*\*Every turn ends with words or a question,\*\*/);
  assert.match(coach, /\*\*The question is the last thing:\*\*/);
  assert.match(coach, /after it write nothing/);
  assert.match(coach, /never say you asked/);
  assert.match(coach, /look that it loads before you say \*\*done\*\*/);
  assert.match(coach, /say it after the work, not before/);
  assert.match(coach, /\*\*Say it back\.\*\*/);
  assert.match(
    coach,
    /takes something big away \(topics, sections, a screen\)/,
  );
  assert.match(coach, /"Just a list" and "hand off all" are such words/);
});

test("Doodle settles a pick the team worked past itself, in one line, and never asks for the tap, also at hand-off", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /\*\*A pick the team worked past settles itself\.\*\*/);
  assert.match(coach, /that way \*\*is\*\* the pick: `pick_way` it/);
  assert.match(coach, /We're working in B, so I took B/);
  assert.match(coach, /Never ask them to tap it or repeat it/);
  assert.match(coach, /Only a real open choice is asked/);
  const handoff = guide("exploration-handoff.md").replace(/\s+/g, " ");
  assert.match(handoff, /Never wait on a pick already clear/);
});

test("Doodle draws logic over time before asking about it, and raises an open Expert point once and before hand-off", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /\*\*Logic over time is drawn\.\*\*/);
  assert.match(
    coach,
    /what happens when X arrives after Y, who can do what when/,
  );
  assert.match(coach, /with the open spot marked; ask there/);
  assert.match(
    guide("exploration-handoff.md").replace(/\s+/g, " "),
    /A point still open .* you mention once, at a natural moment, and again before hand-off/,
  );
});
