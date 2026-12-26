import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { mocksReport } from "../src/extensions/factory/builder/check-reports.ts";
import { mocksSection } from "../src/prototypes/mocks/for-build.ts";
import { git, inGit } from "./git-project.ts";

// What the builder gets of a prototype's mocks, and the check that none is
// left in its branch.

const SAVE = `export default {
  name: "Saving a pick-up time",
  request: "PUT /api/orders/:id/pick-up",
  takes: "{ time }",
  gives: "the time",
  notYet: "The daily report doesn't know it yet.",
  answer: () => ({ body: {} }),
};`;

test("the card lists what the prototype's branch mocks, and the check refuses while it is left", async () => {
  const parent = mkdtempSync(join(tmpdir(), "build-"));
  const project = join(parent, "shop");
  mkdirSync(join(project, "prototype-mocks"), { recursive: true });
  git(project, "init", "--quiet", "--initial-branch=main");
  inGit(project);
  assert.equal(await mocksSection(project, "main"), "");
  git(project, "checkout", "--quiet", "-b", "proto/a");
  writeFileSync(join(project, "prototype-mocks", "save.mjs"), SAVE);
  git(project, "add", ".");
  git(project, "commit", "--quiet", "-m", "Mock");

  const section = await mocksSection(project, "proto/a");
  assert.match(section, /git merge proto\/a/);
  assert.match(
    section,
    /\*\*Saving a pick-up time\*\*: `PUT \/api\/orders\/:id\/pick-up`; in: \{ time \}; out: the time; not known yet: The daily report doesn't know it yet\.; file `prototype-mocks\/save\.mjs`/,
  );
  assert.equal(await mocksSection(project, "no-such-branch"), "");

  assert.match(mocksReport(project), /prototype-mocks\/save\.mjs/);
  rmSync(join(project, "prototype-mocks", "save.mjs"));
  assert.equal(mocksReport(project), "");
  rmSync(parent, { recursive: true, force: true });
});
