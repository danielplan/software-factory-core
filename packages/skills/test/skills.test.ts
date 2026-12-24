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
      "use-factory",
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
  for (const name of [...LOOP, "upgrade-factory", "use-factory"])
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

// Card #775: a check spent most of an hour asleep, waiting for a trial run.

test("building and checking wait in the browser, in short rounds, 10 minutes in all", () => {
  const page = (...path: string[]) =>
    readFileSync(join(skillsFolder, ...path), "utf8").replace(/\s+/g, " ");
  const session = page("factory", "session.md");
  assert.match(session, /`browser_wait_for`/);
  assert.match(session, /`textGone`/);
  assert.match(session, /10 minutes of waiting in all/);
  assert.match(session, /Not proven/);
  assert.match(session, /Never restart a product to keep/);
  const check = page("check-feature", "SKILL.md");
  assert.match(check, /session\.md#time-and-waiting/);
  assert.match(check, /Not proven/);
});

// Card #759: a search tool that did not know the copy stopped a build at once.

test("a search tool that refuses the copy is worked around, never a stop", () => {
  const session = readFileSync(
    join(skillsFolder, "factory", "session.md"),
    "utf8",
  ).replace(/\s+/g, " ");
  assert.match(session, /code search or index tool/);
  assert.match(session, /read and search the files directly and carry on/);
  assert.match(session, /even when instructions call that tool required/);
  assert.match(session, /worked without the tool/);
  assert.match(session, /never a reason to stop/);
  assert.match(session, /access limits still/);
});

// A tool that keeps failing ends the card with a setup stop, not endless tries.

test("the builder tries a failing tool twice, then stops with setup", () => {
  const stopping = readFileSync(
    join(skillsFolder, "factory", "stopping.md"),
    "utf8",
  ).replace(/\s+/g, " ");
  assert.match(stopping, /at most twice per failure/);
  assert.match(stopping, /Finish `factory_problem` only when nothing/);
  assert.match(stopping, /a trade-off, not a stop/);
  assert.match(stopping, /Do not keep trying, wait/);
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
