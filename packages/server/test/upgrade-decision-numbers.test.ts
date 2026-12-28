import assert from "node:assert/strict";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { allKits } from "@software-factory/kits";
import { checkDocs, templateFolder } from "@software-factory/knowledge-base";

import { decisionNumbers } from "../src/upgrade/decision-numbers.ts";
import { upgradeFactory } from "../src/upgrade/upgrade.ts";

// 0.16.7: a decision takes its card's number and the list of decisions is
// written from the records. The upgrade brings the rule and the list, and
// renames nothing.

const EXAMPLE = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "examples",
  "acme",
);

const record = (title: string, status = "accepted") =>
  `---\nstatus: ${status}\ndate: 2026-03-01\ndecision-makers: the owner\n---\n\n# ${title}\n\n## Context and Problem Statement\n\n## Considered Options\n\n## Decision Outcome\n`;

function factory(index: string) {
  const project = mkdtempSync(join(tmpdir(), "numbers-"));
  const docs = join(project, "docs");
  cpSync(join(templateFolder, "context"), docs, { recursive: true });
  const decisions = join(docs, "decisions");
  // This release still had the page in how-to/: a later one moves it.
  mkdirSync(join(docs, "how-to"));
  const page = join(docs, "how-to", "maintain-the-knowledge-base.md");
  renameSync(join(docs, "guides", "maintain-the-knowledge-base.md"), page);
  // As a project from before: no rule about card numbers.
  writeFileSync(
    page,
    readFileSync(page, "utf8").replace(/\nA decision takes[\s\S]*?\n\n/, "\n"),
  );
  writeFileSync(join(decisions, "0051-sort.md"), record("Sort"));
  writeFileSync(
    join(decisions, "0024-reviewers.md"),
    record("Reviewers", "superseded by 0025"),
  );
  writeFileSync(join(decisions, "index.md"), index);
  const read = (name: string) => readFileSync(join(decisions, name), "utf8");
  return { root: join(project, "factory"), docs, decisions, page, read };
}

const HEAD = "# Decisions\n\n**Type:** Index · Answers: which?\n\n";

test("the rule and the list come, and what the list said moves into the record", async () => {
  const { root, docs, decisions, page, read } = factory(
    `${HEAD}- [0024: Reviewers](0024-reviewers.md) (superseded by 0025)\n- [0051: Sort](0051-sort.md) (partly superseded by 0052)\n`,
  );
  const names = readdirSync(decisions);
  const said = decisionNumbers(root);
  assert.deepEqual(said.left, []);
  assert.equal(said.done.length, 2);
  assert.deepEqual(readdirSync(decisions), names);
  assert.match(read("0051-sort.md"), /^status: partly superseded by 0052$/m);
  assert.match(
    read("index.md"),
    /- \[0051: Sort\]\(0051-sort\.md\) \(partly superseded by 0052\)/,
  );
  assert.match(readFileSync(page, "utf8"), /takes its card's number/);
  assert.deepEqual(
    (await checkDocs(docs, { knowledgeBase: true })).filter(
      (p) => p.file.startsWith("decisions/") && !/Orphan/.test(p.message),
    ),
    [],
  );
  assert.deepEqual(decisionNumbers(root), { done: [], left: [] });
});

test("a list saying what no record can hold is left to the owner, untouched", () => {
  const index = `${HEAD}- [0051: Sort](0051-sort.md) and more words\n`;
  const { root, read } = factory(index);
  const said = decisionNumbers(root);
  assert.match(said.left.join(), /0051-sort\.md/);
  assert.equal(read("index.md"), index);
});

test("an upgrade of the example project changes no existing record", async () => {
  const project = mkdtempSync(join(tmpdir(), "acme-"));
  cpSync(EXAMPLE, project, { recursive: true });
  const decisions = join(project, "docs", "decisions");
  mkdirSync(decisions, { recursive: true });
  const records = () =>
    readdirSync(decisions)
      .filter((name) => name !== "index.md")
      .map((name) => [name, readFileSync(join(decisions, name), "utf8")]);
  const before = records();
  await upgradeFactory({
    project,
    root: join(project, "factory"),
    kits: allKits,
    extensions: [],
  });
  assert.ok(before.length > 0);
  assert.deepEqual(records(), before);
});
