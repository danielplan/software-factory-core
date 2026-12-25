import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { doodleFolder, skillsFolder } from "@software-factory/skills";

// How a team's correction becomes a design rule (card 850): Doodle notes it,
// the builder writes it, the feature check reads the same pages.

const flat = (text: string) => text.replace(/\s+/g, " ");
const skill = (name: string) =>
  flat(readFileSync(join(skillsFolder, name), "utf8"));

test("Doodle notes a correction in the plan and asks only on a clash", () => {
  const page = flat(readFileSync(join(doodleFolder, "docs/plan.md"), "utf8"));
  assert.match(page, /`Correction:` line/);
  assert.match(page, /only when it clashes/);
});

test("the builder writes design rules only from the team's words and picks, and says each on the card's page", () => {
  const rules = skill("build/docs/design-rules.md");
  assert.match(rules, /Only from what the team said or picked on this card/);
  assert.match(rules, /good beside not/);
  assert.match(rules, /`Learned: a card carries one label, its type`/);
  assert.match(rules, /no sources or quotes/i);
});

test("Build and Try it read the same design pages", () => {
  for (const file of ["build/docs/screens.md", "try-it/docs/screens.md"])
    assert.match(skill(file), /design pages \(`design` in `factory\.json`\)/);
});

test("the builder's pages take a prototype's states as the full list and expect the whole page", () => {
  assert.match(
    skill("build/docs/screens.md"),
    /the whole page it changes, and every state it lists/,
  );
  assert.match(skill("build/docs/screens.md"), /the full list, not a start/);
  assert.match(
    skill("try-it/docs/screens.md"),
    /every state the prototype lists, by its address/,
  );
});
