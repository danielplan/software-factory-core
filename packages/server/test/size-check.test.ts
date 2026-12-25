import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { createFactoryFolder } from "@software-factory/core";
import { GIT, templateFolder } from "@software-factory/knowledge-base";
import { templatesFolder } from "@software-factory/skills";

import {
  checkSizeHere,
  CODE_LINES,
  LINE_CHARACTERS,
  sizeProblems,
} from "../src/size-check.ts";

// Files stay small: code within its lines, pages within their words, no
// long lines; a file already past a limit may stay, but not grow.

const lines = (count: number): string =>
  Array.from(
    { length: count },
    (_, i) => `const a${String(i)} = ${String(i)};`,
  ).join("\n") + "\n";
const words = (count: number): string =>
  "# Page\n\n" + Array.from({ length: count }, () => "word").join(" ") + "\n";
const longLine = `const text = "${"a sentence that goes on ".repeat(20)}";\n`;

test("a new code file over the limit is too big", () => {
  const [problem] = sizeProblems("src/a.ts", lines(CODE_LINES + 1), undefined);
  assert.match(problem ?? "", /src\/a\.ts: 401 lines, over 400\. Split it/);
  assert.deepEqual(sizeProblems("src/a.ts", lines(CODE_LINES), undefined), []);
});

test("a big file may stay or shrink, but not grow", () => {
  const before = lines(CODE_LINES + 100);
  assert.deepEqual(sizeProblems("src/a.svelte", before, before), []);
  assert.deepEqual(
    sizeProblems("src/a.svelte", lines(CODE_LINES + 50), before),
    [],
  );
  const [problem] = sizeProblems(
    "src/a.svelte",
    lines(CODE_LINES + 102),
    before,
  );
  assert.match(
    problem ?? "",
    /502 lines, 2 more, and already over 400\. Move a part/,
  );
});

test("a product's words count as code, other data and generated files don't", () => {
  const big = lines(CODE_LINES + 1);
  assert.equal(
    sizeProblems("app/src/i18n/locales/en.json", big, undefined).length,
    1,
  );
  assert.deepEqual(sizeProblems("factory/board.json", big, undefined), []);
  assert.deepEqual(sizeProblems("package-lock.json", big, undefined), []);
  assert.deepEqual(sizeProblems("app/dist/a.js", big, undefined), []);
  assert.deepEqual(sizeProblems("src/types.d.ts", big, undefined), []);
  assert.deepEqual(
    sizeProblems(".claude/skills/a/SKILL.md", words(5000), undefined),
    [],
  );
  assert.deepEqual(sizeProblems(".agents/skills/a/x.ts", big, undefined), []);
  assert.deepEqual(
    sizeProblems("factory/kobble/notes/a.md", words(5000), undefined),
    [],
  );
  assert.deepEqual(sizeProblems("api/migrations/0001.ts", big, undefined), []);
  assert.deepEqual(
    sizeProblems("factory/runs/issue-1-a.md", words(5000), undefined),
    [],
  );
  assert.deepEqual(sizeProblems("CHANGES.md", words(13000), words(12000)), []);
  assert.deepEqual(
    sizeProblems("app/CHANGELOG.md", words(13000), words(12000)),
    [],
  );
});

test("a page keeps to its words, and a long one may not grow", () => {
  assert.match(
    sizeProblems("docs/a.md", words(1300), undefined)[0] ?? "",
    /1302 words, over 1200\. Split the page/,
  );
  assert.deepEqual(sizeProblems("docs/a.md", words(1300), words(1400)), []);
  assert.match(
    sizeProblems("docs/a.md", words(1500), words(1400))[0] ?? "",
    /longer than before \(1402\)/,
  );
});

test("the list of decisions is written by a command and keeps no limit", () => {
  assert.deepEqual(
    sizeProblems("docs/decisions/index.md", words(3000), words(100)),
    [],
  );
});

test("no more long lines than before, except ones that can't be broken", () => {
  assert.ok(longLine.length > LINE_CHARACTERS);
  assert.match(
    sizeProblems("src/prompt.ts", longLine, undefined)[0] ?? "",
    /1 more line over 300 characters\. Break it: one sentence/,
  );
  assert.deepEqual(sizeProblems("src/prompt.ts", longLine, longLine), []);
  assert.match(
    sizeProblems("src/prompt.ts", longLine + longLine, longLine)[0] ?? "",
    /1 more line over/,
  );
  const table = `| ${"cell ".repeat(80)} |\n`;
  const address = `See https://example.com/${"a".repeat(400)}\n`.replace(
    "See ",
    "",
  );
  assert.deepEqual(sizeProblems("docs/a.md", table + address, undefined), []);
  assert.deepEqual(sizeProblems("notes.txt", longLine, undefined), []);
  assert.deepEqual(
    sizeProblems(
      "app/locales/en.json",
      `{"a": "${"words ".repeat(80)}"}\n`,
      undefined,
    ),
    [],
  );
});

test("the command reads what is staged and compares it with the last commit", () => {
  const project = mkdtempSync(join(tmpdir(), "size-"));
  createFactoryFolder(
    join(project, "factory"),
    { name: "Shop" },
    {
      knowledgeBase: templateFolder,
      agents: join(templatesFolder, "AGENTS.md"),
    },
  );
  const git = (...args: string[]) =>
    execFileSync(GIT, args, { cwd: project, stdio: "ignore" });
  git("init", "-q");
  git("config", "user.email", "a@example.com");
  git("config", "user.name", "A");
  mkdirSync(join(project, "src"));
  writeFileSync(join(project, "src", "big.ts"), lines(CODE_LINES + 10));
  writeFileSync(join(project, "src", "small.ts"), lines(10));
  git("add", "src");
  git("commit", "-q", "-m", "start");

  const said: string[] = [];
  const check = () => {
    said.length = 0;
    return checkSizeHere(project, ["src/big.ts", "src/small.ts"], (line) =>
      said.push(line),
    );
  };
  assert.equal(check(), 0);

  writeFileSync(join(project, "src", "big.ts"), lines(CODE_LINES + 20));
  git("add", "src/big.ts");
  assert.equal(check(), 1);
  assert.match(said.join("\n"), /src\/big\.ts: 420 lines, 10 more/);
  assert.match(said.join("\n"), /may stay as it is, but not grow/);

  // Only what is staged counts
  writeFileSync(join(project, "src", "big.ts"), lines(CODE_LINES + 9));
  git("add", "src/big.ts");
  writeFileSync(join(project, "src", "big.ts"), lines(CODE_LINES + 90));
  assert.equal(check(), 0);

  // With nothing staged for it (run before `git add`), the file as it is
  git("reset", "-q", "--", "src/big.ts");
  assert.equal(check(), 1);
  assert.match(said.join("\n"), /src\/big\.ts: 490 lines/);
  git("checkout", "--", "src/big.ts");

  // A file named by hand, not staged, is read as it is
  writeFileSync(join(project, "src", "new.ts"), lines(CODE_LINES + 1));
  said.length = 0;
  assert.equal(
    checkSizeHere(join(project, "src"), ["new.ts", "gone.ts"], (line) =>
      said.push(line),
    ),
    1,
  );
  assert.match(said.join("\n"), /src\/new\.ts: 401 lines/);
});

test("a merge counts only growth neither side had", () => {
  const read =
    (merged: string, ours: string, theirs: string | undefined) => () => ({
      now: merged,
      before: ours,
      merged: { theirs },
    });
  const project = mkdtempSync(join(tmpdir(), "size-merge-"));
  createFactoryFolder(
    join(project, "factory"),
    { name: "Shop" },
    {
      knowledgeBase: templateFolder,
      agents: join(templatesFolder, "AGENTS.md"),
    },
  );
  const big = lines(CODE_LINES + 20);
  const said: string[] = [];
  const check = (versions: ReturnType<typeof read>) =>
    checkSizeHere(project, ["src/big.ts"], (l) => said.push(l), versions);
  // Brought in unchanged from main, new or grown there
  assert.equal(check(read(big, lines(10), big)), 0);
  assert.equal(check(read(big, lines(10), undefined)), 1);
  // Grown past both sides by the merge itself
  assert.equal(
    check(read(big, lines(CODE_LINES + 10), lines(CODE_LINES + 5))),
    1,
  );
  assert.match(said.join("\n"), /src\/big\.ts: 420 lines, 10 more/);
});

test("a real merge of main may bring in main's big files", () => {
  const project = mkdtempSync(join(tmpdir(), "size-git-merge-"));
  createFactoryFolder(
    join(project, "factory"),
    { name: "Shop" },
    {
      knowledgeBase: templateFolder,
      agents: join(templatesFolder, "AGENTS.md"),
    },
  );
  const git = (...args: string[]) =>
    execFileSync(GIT, args, { cwd: project, stdio: "ignore" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "a@example.com");
  git("config", "user.name", "A");
  mkdirSync(join(project, "src"));
  writeFileSync(join(project, "src", "small.ts"), lines(10));
  git("add", "-A");
  git("commit", "-q", "-m", "start");
  git("checkout", "-q", "-b", "card");
  writeFileSync(join(project, "src", "card.ts"), lines(10));
  git("add", "src");
  git("commit", "-q", "-m", "card");
  git("checkout", "-q", "main");
  writeFileSync(join(project, "src", "big.ts"), lines(CODE_LINES + 20));
  git("add", "src");
  git("commit", "-q", "--no-verify", "-m", "main grew");
  git("checkout", "-q", "card");
  git("merge", "-q", "--no-commit", "main");
  const said: string[] = [];
  assert.equal(
    checkSizeHere(project, ["src/big.ts"], (l) => said.push(l)),
    0,
  );
});

test("the command needs a factory", () => {
  const said: string[] = [];
  assert.equal(
    checkSizeHere(mkdtempSync(join(tmpdir(), "none-")), ["a.ts"], (l) =>
      said.push(l),
    ),
    1,
  );
  assert.match(said[0] ?? "", /no factory here/);
});
