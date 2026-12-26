import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { doodleFolder, skillsFolder } from "@software-factory/skills";

// How a team's correction becomes a design rule: Doodle writes it into the
// design page as people talk (card 1028), the builder writes what comes up
// later (card 850), and the feature check reads the same pages.

const flat = (text: string) => text.replace(/\s+/g, " ");
const skill = (name: string) =>
  flat(readFileSync(join(skillsFolder, name), "utf8"));

test("Doodle writes a correction into its design page and asks only on a clash", () => {
  const page = flat(
    readFileSync(join(doodleFolder, "docs/in-kobble.md"), "utf8"),
  );
  assert.match(page, /goes into the design page that covers it/);
  assert.match(page, /as you talk, not into the plan/);
  assert.match(page, /only when it clashes/);
});

test("the builder writes design rules only from the team's words, and says each on the card's page", () => {
  const rules = skill("build/docs/screens.md");
  assert.match(rules, /Only what the team said becomes a rule/);
  assert.match(rules, /`Learned: …`/);
});

test("Build and Try it read the same design pages", () => {
  for (const file of ["build/docs/screens.md", "try-it/docs/screens.md"])
    assert.match(skill(file), /design pages \(`design` in `factory\.json`\)/);
});

test("the builder's pages count every state of a prototype", () => {
  assert.match(
    skill("build/docs/screens.md"),
    /what people agreed on, every state included/,
  );
  assert.match(
    skill("try-it/docs/screens.md"),
    /every state the prototype lists, by its address/,
  );
});
