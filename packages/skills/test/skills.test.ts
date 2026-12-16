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
      "try-out",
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

// Card #641: what was agreed in an exploration reaches the builder, gaps are
// asked on the card, and the check compares with the drawings too.

const words = (...path: string[]) =>
  readFileSync(join(skillsFolder, ...path), "utf8").replace(/\s+/g, " ");

test("the builder reads the exploration first, then asks on the card, and never settles it only in its notes", () => {
  // "Build as asked" stays for whether there is something to build.
  assert.match(
    words("implement", "SKILL.md"),
    /When you are not sure there is something to build, build as asked/,
  );
  const implement = words("implement", "unclear.md");
  assert.match(implement, /names something it does not explain/);
  assert.match(implement, /lacks a part the card describes/);
  assert.match(implement, /drawing and the text differ/);
  assert.match(implement, /factory\/kobble\/explorations\/<id>\//);
  assert.match(implement, /say so in the run file/);
  assert.match(implement, /ask on the card before building that part/);
  assert.match(implement, /suggested answer/);
  assert.match(implement, /never settle it only in the run file/i);
  assert.match(
    implement,
    /would another reasonable choice change what a person sees or gets/,
  );
  const look = words("factory", "first-look.md");
  assert.match(look, /Is everything the card names explained/);
});

test("the feature check counts the drawings as agreed and does not pass a part that is there but empty", () => {
  const check = words("check-feature", "drawings.md");
  assert.match(check, /Its drawings are on the card/);
  assert.match(check, /real content/);
  const proof = words("check-feature", "proof.md");
  assert.match(proof, /present but empty \(.*\) is Not proven/);
  assert.match(proof, /real content from the running product/);
});

test("the hand-off explains each named part of a screen in one line", () => {
  for (const guide of ["handoff-spec.md", "card-update.md"]) {
    const text = readFileSync(
      join(skillsFolder, "..", "guides", guide),
      "utf8",
    ).replace(/\s+/g, " ");
    assert.match(
      text,
      /explain each named part of a screen in one line/i,
      guide,
    );
    assert.match(
      text,
      /the stage line: the card's steps in order, the current one lit up/,
      guide,
    );
  }
});

// Card #675: a bug is tried out in the running product before a card is
// written, by a person's own coding agent and by Sieve, with one method.

test("try-out names its steps, its copy, its cleanup and where Sieve stops", () => {
  const skill = readFileSync(join(skillsFolder, "try-out", "SKILL.md"), "utf8");
  assert.match(skill, /^name: try-out$/m);
  const text = skill.replace(/\s+/g, " ");
  assert.match(text, /the product first/);
  for (const step of [
    "Get the exact case",
    "Look for earlier tries",
    "Use a copy",
    "in a real browser",
    "Look around the same feature",
    "Find the cause of each",
    "Clean up",
    "Report",
    "Then the card",
  ])
    assert.ok(text.includes(step), step);
  assert.match(text, /that is "could not try", not "works"/);
  assert.match(
    text,
    /Never press buttons in someone's open work or the live app/,
  );
  assert.match(text, /Stay with this feature/);
  assert.match(text, /When Sieve runs this, it stops after step 8/);
  assert.match(text, /does not replace `check-feature`/);
});

test("the kobble skill names what is unclear before an exploration, and tries a reported bug out first", () => {
  const kobble = words("kobble", "SKILL.md");
  assert.match(kobble, /First name what is unclear/);
  assert.match(kobble, /don't propose an exploration/);
  assert.match(kobble, /say which ones you chose/);
  assert.match(kobble, /A bug the owner reports is tried out first/);
  assert.match(kobble, /\(the `try-out` skill\)/);
  assert.match(kobble, /the card is written from what you saw/);
});
