import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";

import { listSkills, skillsFolder, templatesFolder } from "../src/index.ts";

// The skills as a company gets them: every skill named and described, the
// factory skill routing to each. (No company in it: the core's guard,
// packages/core/test/no-company.test.ts, checks every file.)

const LOOP = [
  "plan",
  "prototype",
  "implement",
  "refactor",
  "check-feature",
  "demo",
  "record-learnings",
  "resolve-conflicts",
  "fix-checks",
];

test("every skill has a name, matching its folder, and a description", () => {
  const skills = listSkills();
  assert.deepEqual(
    skills.map((skill) => skill.name),
    [
      "explore",
      "factory",
      "kobble",
      ...LOOP,
      "check-main",
      "persona-test",
      "understand",
      "upgrade-factory",
    ].sort((a, b) => a.localeCompare(b)),
  );
  for (const skill of skills) {
    assert.equal(basename(dirname(skill.file)), skill.name);
    assert.ok(skill.description.length > 40, `${skill.name}: description`);
  }
});

test("the factory skill links to every other skill", () => {
  const factory = readFileSync(
    join(skillsFolder, "factory", "SKILL.md"),
    "utf8",
  );
  for (const name of [...LOOP, "upgrade-factory", "kobble"])
    assert.ok(factory.includes(`(../${name}/SKILL.md)`), `links ${name}`);
});

test("resolve-conflicts tells a clash by hand from one in the line", () => {
  const text = readFileSync(
    join(skillsFolder, "resolve-conflicts", "SKILL.md"),
    "utf8",
  );
  assert.ok(text.includes("Inside the factory's line, or by hand"));
  assert.ok(text.includes("**Resolve**"), "suggests sending the card back");
  assert.ok(text.includes("browser and end-to-end tests"), "full checks");
  assert.ok(text.includes("Say which checks ran"), "says which ran");
});

test("a skill without frontmatter has an empty name and description", () => {
  const folder = mkdtempSync(join(tmpdir(), "skills-"));
  mkdirSync(join(folder, "bare"));
  writeFileSync(join(folder, "bare", "SKILL.md"), "Just text.\n");
  assert.deepEqual(listSkills(folder), [
    { name: "", description: "", file: join(folder, "bare", "SKILL.md") },
  ]);
});

test("the AGENTS.md template marks where the company fills in its own", () => {
  const template = readFileSync(join(templatesFolder, "AGENTS.md"), "utf8");
  assert.ok((template.match(/<!-- company: /g) ?? []).length >= 3);
  assert.match(template, /Start with the `factory` skill/);
});

// Card #465: the auto-mode check reviews a command without its leading
// folder change, so the builder and the feature check never start one so.

test("the builder's guide says to start no command with a folder change", () => {
  const session = readFileSync(
    join(skillsFolder, "factory", "session.md"),
    "utf8",
  ).replace(/\s+/g, " ");
  assert.match(session, /Never start a command with a folder change/);
  assert.match(session, /full paths/);
  assert.match(session, /The same goes for the feature check/);
});
