import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  writeDecisionList,
  writeOverviews,
} from "@software-factory/knowledge-base";

import { mergeMain } from "../src/copies/main-merge.ts";
import { run } from "../src/processes.ts";

// Seen on the build line: two cards built side by side each added a lesson
// at the end of the same page; bringing main in clashed there and cost a
// resolve session and a second sync.

const git = (cwd: string, ...args: string[]) =>
  run("git", ["-C", cwd, ...args]);

function write(root: string, file: string, text: string) {
  mkdirSync(join(root, file, ".."), { recursive: true });
  writeFileSync(join(root, file), text);
}

test("a lessons page that clashes keeps both lessons; any other clash stays", async () => {
  const root = mkdtempSync(join(tmpdir(), "lessons-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  const page = "docs/lessons/web.md";
  write(root, page, "# Lessons\n\n- First.\n");
  write(root, "src/a.ts", "export const a = 1;\n");
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "start");
  await git(root, "checkout", "-qb", "card");
  write(root, page, "# Lessons\n\n- First.\n- From the card.\n");
  write(root, "src/a.ts", "export const a = 2;\n");
  await git(root, "commit", "-qam", "card");
  await git(root, "checkout", "-q", "main");
  write(root, page, "# Lessons\n\n- First.\n- From main.\n");
  write(root, "src/a.ts", "export const a = 3;\n");
  await git(root, "commit", "-qam", "main");
  await git(root, "checkout", "-q", "card");
  const left = await mergeMain(root, "main", "main");

  assert.deepEqual(left, ["src/a.ts"]);
  const merged = readFileSync(join(root, page), "utf8");
  assert.match(merged, /- From the card\.\n/);
  assert.match(merged, /- From main\.\n/);
  assert.doesNotMatch(merged, /<<<<<<<|>>>>>>>/);
  assert.equal(
    (await git(root, "diff", "--name-only", "--diff-filter=U")).trim(),
    "src/a.ts",
  );
});

test("a single lessons.md page clashes the same way: both lessons stay", async () => {
  const root = mkdtempSync(join(tmpdir(), "lessons-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  const page = "kit/rules/lessons.md";
  write(root, page, "# Lessons\n\n- First.\n");
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "start");
  await git(root, "checkout", "-qb", "card");
  write(root, page, "# Lessons\n\n- First.\n- From the card.\n");
  await git(root, "commit", "-qam", "card");
  await git(root, "checkout", "-q", "main");
  write(root, page, "# Lessons\n\n- First.\n- From main.\n");
  await git(root, "commit", "-qam", "main");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), []);
  const merged = readFileSync(join(root, page), "utf8");
  assert.match(merged, /- From the card\.\n/);
  assert.match(merged, /- From main\.\n/);
  assert.equal((await git(root, "status", "--porcelain")).trim(), "");
});

// Seen on the build line (issue #404): the sync passed in a second while
// a docs page still had the markers of an earlier merge, committed as they
// were; the checks then failed on them.
async function cardWithMain() {
  const root = mkdtempSync(join(tmpdir(), "markers-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  write(root, "docs/guide.md", "# Guide\n\nOne.\n");
  write(root, "docs/title.md", "Title\n");
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "start");
  await git(root, "checkout", "-qb", "card");
  return root;
}

test("conflict markers the branch committed still clash, even with main in", async () => {
  const root = await cardWithMain();
  write(
    root,
    "docs/guide.md",
    "# Guide\n\n<<<<<<< HEAD\nOne.\n=======\nTwo.\n>>>>>>> main\n",
  );
  // A line of seven "=" alone is a heading's underline, not a clash.
  write(root, "docs/title.md", "Title\n=======\n");
  await git(root, "commit", "-qam", "card, markers and all");

  assert.deepEqual(await mergeMain(root, "main", "main"), ["docs/guide.md"]);
  write(root, "docs/guide.md", "# Guide\n\nOne.\nTwo.\n");
  await git(root, "commit", "-qam", "settled");
  assert.deepEqual(await mergeMain(root, "main", "main"), []);
});

test("a merge left open clashes, even with work not committed beside it", async () => {
  const root = await cardWithMain();
  write(root, "docs/guide.md", "# Guide\n\nFrom the card.\n");
  await git(root, "commit", "-qam", "card");
  await git(root, "checkout", "-q", "main");
  write(root, "docs/guide.md", "# Guide\n\nFrom main.\n");
  await git(root, "commit", "-qam", "main");
  await git(root, "checkout", "-q", "card");
  await git(root, "merge", "-q", "main").catch(() => "");
  write(root, "docs/title.md", "Title, changed\n");

  assert.deepEqual(await mergeMain(root, "main", "main"), ["docs/guide.md"]);
  // Staged as it is, markers and all: no longer unmerged, still a clash.
  await git(root, "add", "docs/guide.md");
  assert.deepEqual(await mergeMain(root, "main", "main"), ["docs/guide.md"]);
});

const record = (title: string, status = "accepted") =>
  `---\nstatus: ${status}\ndate: 2026-03-01\ndecision-makers: the owner\n---\n\n# ${title}\n`;

const INDEX = "# Decisions\n\n**Type:** Index · Answers: which?\n";

async function repository() {
  const root = mkdtempSync(join(tmpdir(), "overview-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  return root;
}

// A knowledge base with one decision, and a branch for a card.
async function cardWithDecisions() {
  const root = mkdtempSync(join(tmpdir(), "decisions-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  write(root, "docs/decisions/0001-one.md", record("One"));
  write(root, "docs/decisions/index.md", INDEX);
  writeDecisionList(join(root, "docs/decisions"));
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "start");
  await git(root, "checkout", "-qb", "card");
  return root;
}

async function decides(root: string, number: string, title: string) {
  write(root, `docs/decisions/${number}-${title}.md`, record(title));
  writeDecisionList(join(root, "docs/decisions"));
  await git(root, "add", ".");
  await git(root, "commit", "-qm", title);
}

const list = (root: string) =>
  readFileSync(join(root, "docs/decisions/index.md"), "utf8");

test("two cards' decisions meet on the list only: it is written again, no clash", async () => {
  const root = await cardWithDecisions();
  await decides(root, "0962", "spot");
  await git(root, "checkout", "-q", "main");
  await decides(root, "0921", "backlog");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), []);
  assert.match(list(root), /0921: backlog\][^\n]*\n- \[0962: spot\]/);
  assert.doesNotMatch(list(root), /<<<<<<<|>>>>>>>/);
  assert.equal((await git(root, "status", "--porcelain")).trim(), "");
});

test("the list is written again beside another clash, which stays for the agent", async () => {
  const root = await cardWithDecisions();
  write(root, "src/a.ts", "export const a = 2;\n");
  await decides(root, "0962", "spot");
  await git(root, "checkout", "-q", "main");
  write(root, "src/a.ts", "export const a = 3;\n");
  await decides(root, "0921", "backlog");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), ["src/a.ts"]);
  assert.match(list(root), /0962: spot/);
  assert.doesNotMatch(list(root), /<<<<<<<|>>>>>>>/);
});

test("words around the list that both sides changed stay a clash", async () => {
  const root = await cardWithDecisions();
  const about = async (words: string) => {
    write(root, "docs/decisions/index.md", list(root).replace("which?", words));
    await git(root, "commit", "-qam", words);
  };
  await about("which ones?");
  await git(root, "checkout", "-q", "main");
  await about("what was chosen?");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), [
    "docs/decisions/index.md",
  ]);
});

test("a list split off below the folder that clashes is written again too", async () => {
  const root = await cardWithDecisions();
  const sub = "docs/decisions/first/index.md";
  const supersede = async (number: string, by: string) => {
    write(root, `docs/decisions/${number}-x.md`, record(number, by));
    writeDecisionList(join(root, "docs/decisions"));
    await git(root, "commit", "-qam", by);
  };
  await git(root, "checkout", "-q", "main");
  write(root, "docs/decisions/0002-x.md", record("0002"));
  write(root, "docs/decisions/0003-x.md", record("0003"));
  write(
    root,
    sub,
    `${INDEX}\n- [0002](../0002-x.md)\n- [0003](../0003-x.md)\n`,
  );
  writeDecisionList(join(root, "docs/decisions"));
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "split");
  await git(root, "checkout", "-q", "card");
  await git(root, "merge", "-q", "main");
  await supersede("0002", "superseded by 0009");
  await git(root, "checkout", "-q", "main");
  await supersede("0003", "superseded by 0008");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), []);
  const merged = readFileSync(join(root, sub), "utf8");
  assert.match(merged, /superseded by 0009\)\n- [^\n]*superseded by 0008\)/);
});

const about = (title: string) =>
  `# ${title}\n\n**Type:** Reference · Answers: what is ${title}?\n`;

test("two cards' pages meet on an overview only: it is written again, no clash", async () => {
  const root = await repository();
  const lessons = "docs/lessons";
  const overview = `${lessons}/factory/index.md`;
  write(
    root,
    overview,
    "# Factory\n\n**Type:** Index · Answers: which?\n\n<!-- Written from the pages -->\n",
  );
  write(root, `${lessons}/factory/one.md`, about("One"));
  write(
    root,
    `${lessons}/index.md`,
    "# Lessons\n\n<!-- Written from the pages -->\n",
  );
  const adds = async (name: string) => {
    write(root, `${lessons}/factory/${name}.md`, about(name));
    writeOverviews(join(root, "docs"));
    await git(root, "add", ".");
    await git(root, "commit", "-qm", name);
  };
  await adds("Two");
  await git(root, "checkout", "-qb", "card");
  await adds("Card");
  await git(root, "checkout", "-q", "main");
  await adds("Main");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), []);
  const written = readFileSync(join(root, overview), "utf8");
  assert.match(written, /\[One\][\s\S]*\[Two\][\s\S]*\[Main\][\s\S]*\[Card\]/);
  assert.doesNotMatch(written, /<<<<<<<|>>>>>>>/);
  assert.equal(writeOverviews(join(root, "docs")), false);
  assert.equal((await git(root, "status", "--porcelain")).trim(), "");
});

test("a lesson in an area's folder that clashes keeps both lessons", async () => {
  const root = await repository();
  const page = "docs/lessons/factory/web.md";
  const adds = async (lines: string) => {
    write(root, page, `# Lessons\n\n- First.\n${lines}`);
    await git(root, "add", ".");
    await git(root, "commit", "-qm", "lesson");
  };
  await adds("");
  await git(root, "checkout", "-qb", "card");
  await adds("- From the card.\n");
  await git(root, "checkout", "-q", "main");
  await adds("- From main.\n");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), []);
  const merged = readFileSync(join(root, page), "utf8");
  assert.match(merged, /- From the card\.\n/);
  assert.match(merged, /- From main\.\n/);
});
