import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";

import { listSkills, skillsFolder, templatesFolder } from "../src/index.ts";

// The skills as a company gets them: every skill named and described, the
// factory skill routing to each. (No company in it: the core's guard,
// packages/core/test/no-company.test.ts, checks every file.)

const LOOP = ["plan", "prototype", "build", "try-it", "demo"];

test("every skill has a name, matching its folder, and a description", () => {
  const skills = listSkills();
  assert.deepEqual(
    skills.map((skill) => skill.name),
    [
      "explore",
      "factory",
      "use-factory",
      ...LOOP,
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
  for (const name of [...LOOP, "upgrade-factory", "use-factory"])
    assert.ok(factory.includes(`(../${name}/SKILL.md)`), `links ${name}`);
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

// What the two agents' pages keep from earlier cards.

const words = (...path: string[]) =>
  readFileSync(join(skillsFolder, ...path), "utf8").replace(/\s+/g, " ");

test("Build looks whether there is still something to do, and asks only what a person must say", () => {
  const build = words("build", "SKILL.md");
  assert.match(build, /Is there still something to do/);
  assert.match(build, /Ask only/);
  assert.match(
    words("build", "docs", "keys.md"),
    /never write down the real value|Never read, ask for or write down/,
  );
});

test("Try it is somebody else's, and what it didn't see gets no tick", () => {
  assert.match(words("try-it", "SKILL.md"), /You didn't build this/);
  assert.match(
    words("try-it", "SKILL.md"),
    /A tick for something you didn't see is not/,
  );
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
  assert.match(text, /does not replace `try-it`/);
});

test("the use-factory skill names what is unclear before an exploration, and tries a reported bug out first", () => {
  const skill = words("use-factory", "SKILL.md");
  assert.match(skill, /First name what is unclear/);
  assert.match(skill, /don't propose an exploration/);
  assert.match(skill, /say which ones you chose/);
  assert.match(skill, /A bug the owner reports is tried out first/);
  assert.match(skill, /\(the `try-out` skill\)/);
  assert.match(skill, /the card is written from what you saw/);
});

// Card #678: the kobble skill became use-factory, with what the owner's own
// assistant learned in use.

test("no skill is called kobble any more, and use-factory says what it is for", () => {
  assert.ok(!listSkills().some((skill) => skill.name === "kobble"));
  const skill = listSkills().find((one) => one.name === "use-factory");
  assert.match(skill?.description ?? "", /^Work with the project's factory/);
  assert.match(skill?.description ?? "", /answer a stuck builder/);
  assert.match(skill?.description ?? "", /asks what it is doing/);
});

test("use-factory: the factory builds, and a decision left to the assistant is shown first", () => {
  const skill = words("use-factory", "SKILL.md");
  assert.match(skill, /The factory builds/);
  assert.match(skill, /small fixes too, go through a card/);
  assert.match(skill, /unless the owner asks for exactly that/);
  assert.match(skill, /"You decide" is not a blank cheque/);
  assert.match(skill, /At most three/);
  assert.match(skill, /Say where things are/);
});

test("use-factory's second pages: writing the card, order, adding, and the board", () => {
  const card = words("use-factory", "writing-the-card.md");
  assert.match(card, /The plan is all the builder sees/);
  assert.match(card, /never a pointer to it/);
  assert.match(card, /Keep the person's own words/);
  assert.match(card, /Say why earlier tries missed/);
  assert.match(card, /The check is the case that failed/);
  assert.match(card, /One card\*\*, unless the owner asks for a split/);
  assert.match(card, /card depends <n> --on <m>` \*\*before\*\* `card agree`/);
  assert.match(card, /being built on the same part/);
  assert.match(card, /Still in To do: a comment and a new `card agree`/);
  assert.match(card, /a card of its own that depends on it/);
  assert.match(card, /pause it and send it back to To do from the page/);
  const board = words("use-factory", "on-the-board.md");
  assert.match(board, /not ready to hand off/);
  assert.match(board, /Find the real cause first/);
  assert.match(board, /An answer without a change only fails again/);
  assert.match(board, /numbered per project/);
});

test("use-factory's pages stay within the size limit and are linked from the skill", () => {
  const skill = words("use-factory", "SKILL.md");
  for (const page of ["writing-the-card.md", "on-the-board.md"]) {
    assert.ok(skill.includes(`(${page})`), `links ${page}`);
    assert.ok(words("use-factory", page).split(" ").length <= 1200, page);
  }
  assert.ok(skill.split(" ").length <= 1200);
});

test("no skill, guide or page of the core calls the old skill by its old name", () => {
  const files = [
    join(skillsFolder, "factory", "SKILL.md"),
    join(skillsFolder, "use-factory", "SKILL.md"),
  ];
  for (const file of files)
    assert.ok(
      !/`kobble`\]|kobble skill|skills\/kobble/i.test(
        readFileSync(file, "utf8"),
      ),
      file,
    );
});

test("Build and Try it keep the lines that prevent real harm", () => {
  const build = words("build", "SKILL.md");
  assert.match(build, /Never loosen or skip a test/);
  assert.match(build, /Never repair people's stored data yourself/);
  const tried = words("try-it", "SKILL.md");
  assert.match(tried, /is the cause corrected, or only covered up/);
  assert.match(tried, /Never replace the thing that was changed/);
});
