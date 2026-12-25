import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder, skillsFolder } from "@software-factory/skills";


// How a team's correction becomes a design rule (card 850): Doodle notes it,
// the builder writes it, the feature check reads the same pages.

const flat = (text: string) => text.replace(/\s+/g, " ");
const skill = (name: string) =>
  flat(readFileSync(join(skillsFolder, name), "utf8"));

test("the builder writes design rules only from the team's words and picks, and says each in the run file", () => {
  assert.match(
    skill("record-learnings/SKILL.md"),
    /only from the team's words and picks on the card, never from what the run added/,
  );
  const rules = skill("record-learnings/design-rules.md");
  assert.match(rules, /good beside not/);
  assert.match(rules, /`Learned: <the rule in short words>`/);
  assert.match(rules, /no sources or quotes/i);
});

test("the builder and the feature check read the same design pages", () => {
  for (const file of [
    "factory/building-screens.md",
    "check-feature/design-pages.md",
  ])
    assert.match(skill(file), /design pages \(`design` in `factory\.json`\)/);
});
