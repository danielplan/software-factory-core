import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { checkDocs, writeDecisionList, writtenList } from "../src/index.ts";

// A decision takes its card's number, and the list of decisions is written
// from the records.

const record = (title: string, status = "accepted", date = "2026-03-01") =>
  `---\nstatus: ${status}\ndate: ${date}\ndecision-makers: the owner\n---\n\n# ${title}\n\n## Context and Problem Statement\n\n## Considered Options\n\n## Decision Outcome\n`;

const HEAD =
  "# Decisions\n\n**Type:** Index · Answers: which choices were made?\n\nOne choice each.\n";
const marker = (date: string) =>
  `<!-- Written from the records by \`npx software-factory check-docs --write\`. Numbered by card after ${date}. -->`;

const items = (index: string) =>
  index.split("\n").filter((line) => line.startsWith("- "));

test("the list holds every record in the order of the numbers, with what supersedes it", () => {
  const written = writtenList(
    HEAD,
    new Map([
      ["0962-on-the-spot.md", record("Merge runs on the spot")],
      ["0921b-second.md", record("The second")],
      ["0921-first.md", record("The first")],
      ["0051-old.md", record("Old [way]", "partly superseded by 0052")],
      ["0105-typed.md", record("Typed", "accepted, extended by 0107")],
      ["index.md", HEAD],
    ]),
  );
  assert.deepEqual(items(written), [
    "- [0051: Old \\[way\\]](0051-old.md) (partly superseded by 0052)",
    "- [0105: Typed](0105-typed.md) (extended by 0107)",
    "- [0921: The first](0921-first.md)",
    "- [0921b: The second](0921b-second.md)",
    "- [0962: Merge runs on the spot](0962-on-the-spot.md)",
  ]);
  assert.ok(written.startsWith(HEAD));
  assert.ok(written.includes(marker("2026-03-01")));
  assert.equal(writtenList(written, new Map()), written);
});

test("in a young project the date decides where old and card numbers mix", () => {
  const before = `${HEAD}\n${marker("2026-02-01")}\n\n- [0001: One](0001-one.md)\n`;
  const written = writtenList(
    before,
    new Map([
      ["0030-thirty.md", record("Thirty", "accepted", "2026-02-01")],
      ["0001-one.md", record("One", "accepted", "2026-01-01")],
      // Card 12's, whose number an older decision has.
      ["0012b-card.md", record("Card twelve", "accepted", "2026-03-02")],
      ["0012-old.md", record("Old twelve", "accepted", "2026-01-12")],
      ["0026-card.md", record("Card 26", "accepted", "2026-04-01")],
    ]),
  );
  assert.deepEqual(
    items(written).map((line) => line.slice(3, line.indexOf(":"))),
    ["0001", "0012", "0030", "0012b", "0026"],
  );
});

test("writing keeps what stands around the list and replaces wrapped items", () => {
  const written = writtenList(
    `${HEAD}\n- [0001 to 0050](first-fifty/index.md)\n- [0001: One, a very\n  long title](0001-one.md)\n\nMore words.\n`,
    new Map([["0001-one.md", record("One")]]),
  );
  assert.match(
    written,
    /first-fifty\/index\.md\)\n\n<!--[^\n]*-->\n\n- \[0001: One\]\(0001-one\.md\)\n\nMore words\.\n$/,
  );
});

function base(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "decisions-"));
  mkdirSync(join(root, "docs", "decisions"), { recursive: true });
  for (const [name, text] of Object.entries(files))
    writeFileSync(join(root, "docs", "decisions", name), text);
  return root;
}

const found = async (root: string) =>
  (await checkDocs(root, { knowledgeBases: ["docs"] }))
    .filter((p) => p.file.startsWith("docs/decisions/") && !p.hint)
    .map((p) => `${p.file}: ${p.message}`)
    .filter((line) => !/Missing page|Orphan page/.test(line));

test("a list that is not up to date is refused, with the command that writes it", async () => {
  const root = base({
    "index.md": HEAD,
    "0962-a.md": record("A"),
    "0921b-b.md": record("B"),
  });
  const stale = await found(root);
  assert.match(
    stale.join("\n"),
    /index\.md: The list of decisions is not up to date: write it with `npx software-factory check-docs --write`/,
  );
  const folder = join(root, "docs", "decisions");
  assert.equal(writeDecisionList(folder), true);
  assert.equal(writeDecisionList(folder), false);
  assert.match(readFileSync(join(folder, "index.md"), "utf8"), /0921b: B/);
  assert.deepEqual(await found(root), []);
});

test("the same number twice is refused, with the name to use instead", async () => {
  const root = base({
    "index.md": HEAD,
    "0116-first.md": record("First", "accepted", "2026-01-01"),
    "0116-second.md": record("Second", "accepted", "2026-01-02"),
    "0116b-taken.md": record("Taken"),
  });
  writeDecisionList(join(root, "docs", "decisions"));
  assert.deepEqual(await found(root), [
    "docs/decisions/0116-second.md: Decision number 0116 is taken by 0116-first.md: name this one 0116c-second.md",
  ]);
});

test("numbers may have more than four digits, but not fewer", async () => {
  const root = base({
    "index.md": HEAD,
    "12045-long.md": record("Long"),
    "962-short.md": record("Short"),
  });
  writeDecisionList(join(root, "docs", "decisions"));
  assert.deepEqual(await found(root), [
    "docs/decisions/962-short.md: Decision not named NNNN-title.md (at least four digits, then b, c… for a second one)",
  ]);
});

test("a list split off below the folder keeps its records, and the main one the rest", async () => {
  const root = base({
    "index.md": `${HEAD}\n- [The first](first/index.md)\n`,
    "0001-one.md": record("One", "superseded by 0002"),
    "0002-two.md": record("Two"),
  });
  const folder = join(root, "docs", "decisions");
  mkdirSync(join(folder, "first"));
  writeFileSync(
    join(folder, "first", "index.md"),
    `${HEAD}\n- [0001: One](../0001-one.md)\n`,
  );
  assert.equal((await found(root)).length, 2);
  writeDecisionList(folder);
  assert.deepEqual(await found(root), []);
  assert.deepEqual(items(readFileSync(join(folder, "index.md"), "utf8")), [
    "- [The first](first/index.md)",
    "- [0002: Two](0002-two.md)",
  ]);
  assert.deepEqual(
    items(readFileSync(join(folder, "first", "index.md"), "utf8")),
    ["- [0001: One](../0001-one.md) (superseded by 0002)"],
  );
});
