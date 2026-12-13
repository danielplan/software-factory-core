import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

// What Doodle is told about Tinker: a member of the exploration's chat,
// named "Tinker" to the team, handed work in one line with roughly how long
// it takes, and one short follow-up of Doodle's once Tinker is done.

test("Doodle names Tinker, a member of the chat, and hands it work in one line with how long it takes", () => {
  const guide = readFileSync(
    join(guidesFolder, "exploration-coach.md"),
    "utf8",
  );
  assert.match(guide, /\*\*Tinker\*\*, your helper kobold/);
  assert.match(guide, /\*\*Tinker is a member of\s+this chat\*\*/);
  assert.match(guide, /name it "Tinker"/);
  assert.match(guide, /never "the maker"/);
  assert.doesNotMatch(guide, /"my helper"/);
  assert.match(guide, /Hand it to Tinker in one line/);
  assert.match(guide, /about 30 s/i);
  assert.match(guide, /a few minutes/);
  assert.match(guide, /Follow up once Tinker is done/);
  assert.match(guide, /say in one line that it is ready to hand off/);
  assert.match(guide, /next in line/);
});

// Doodle aligns with the team and the Expert checks the concept: no goal,
// no problem frame; the idea in the team's words; Product is the concept.

const guide = (name: string) => readFileSync(join(guidesFolder, name), "utf8");

test("Doodle shapes the team's idea into a concept, with no goal and no problem frame", () => {
  const coach = guide("exploration-coach.md");
  assert.doesNotMatch(coach, /goal/i);
  assert.doesNotMatch(coach, /what goes wrong for whom/);
  assert.match(
    coach,
    /\*\*Product\*\* \(`product`\): the concept: the main pieces/,
  );
  assert.match(coach, /In the team's words, one idea per line/);
  assert.match(
    coach,
    /how the pieces of the\s+concept connect \(a small flowchart\)/,
  );
  assert.doesNotMatch(coach, /journey\s+before and after/);
  assert.match(
    coach,
    /\*\*the idea\*\* \(`idea`\): the team's idea in their own words/,
  );
  assert.match(coach, /not the centre of the board/);
  assert.match(coach, /\*\*Step back on a long chain\.\*\*/);
  assert.match(
    coach,
    /park a new\s+direction as an exploration of its own \(`add_exploration`\)/,
  );
  assert.match(coach, /Say what you found missing, even when nobody asked/);
  assert.match(coach, /does the concept hold\s+together and make sense/);
});

test("the Expert checks whether the concept holds together, against the idea", () => {
  const expert = guide("expert.md");
  assert.match(
    expert,
    /\*\*product\*\*: does the concept hold together and make sense: rules that\s+clash, numbers that don't add up, cases the concept has no answer for,\s+pieces that are more than this change needs/,
  );
  assert.doesNotMatch(expert, /problem/i);
  assert.doesNotMatch(expert, /worth it/);
  assert.doesNotMatch(expert, /needed rather than asked for/);
  assert.match(
    expert,
    /the idea, the personas, what was heard, the story on the board/,
  );
});

// A prototype is never a condition for a hand-off (card #460): small
// screens go from the plan and the sketch, a prototype is offered once for
// a new screen whose look is really open, and several unchosen ones are
// asked about once.

test("Doodle hands off without a prototype, and asks once which one when several are unchosen", () => {
  const coach = guide("exploration-coach.md");
  const show = guide("show-what-you-get.md");
  assert.match(coach, /A prototype is never a condition/);
  assert.match(coach, /A small screen made of the product's own pieces/);
  assert.match(coach, /goes from the\s+plan and the sketch: no offer/);
  assert.match(coach, /offer it once, in one line, for a new screen or flow/);
  assert.match(coach, /ask once\s+\(`ask`, one tap\)/);
  assert.match(coach, /"None, from the plan"/);
  for (const text of [coach, show]) {
    assert.doesNotMatch(text, /only after they tried/i);
    assert.doesNotMatch(text, /offer the prototype instead/i);
    assert.doesNotMatch(text, /never offer to hand off while several/i);
  }
  assert.match(show, /never waits for a prototype/);
});
