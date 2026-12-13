import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

// Doodle builds the prototypes itself: no helper in the chat, its builds
// said in the first person in one line with roughly how long they take,
// the chat waiting meanwhile, one build at a time, and one short follow-up
// once the build is done. No guide presents Tinker, the helper who once
// built them, as someone else.

test("Doodle builds the prototype itself, says so in one line with how long it takes, and the chat waits", () => {
  const guide = readFileSync(
    join(guidesFolder, "exploration-coach.md"),
    "utf8",
  );
  assert.match(guide, /\*\*You build it yourself\*\*/);
  assert.match(guide, /\*\*The chat waits while you build\*\*/);
  assert.match(guide, /\*\*one prototype is built at a\s+time\*\*/);
  assert.match(guide, /never "the maker"/);
  assert.doesNotMatch(guide, /"my helper"/);
  assert.match(guide, /Say in one line what you are building/);
  assert.match(guide, /about 30 s/i);
  assert.match(guide, /a few minutes/);
  assert.match(guide, /Follow up once your build is done/);
  assert.match(guide, /say in one line that it is ready to hand off/);
  assert.match(guide, /next in\s+line/);
  for (const name of [
    "exploration-coach.md",
    "sketches.md",
    "prototype-start.md",
    "expert.md",
    "expert-does.md",
    "expert-answer.md",
  ])
    assert.doesNotMatch(
      readFileSync(join(guidesFolder, name), "utf8"),
      /Tinker/,
      name,
    );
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
