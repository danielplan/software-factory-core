// Pages of the agents that are gone or much shorter: nothing an agent reads points to
// one, and an upgrade removes a project's unchanged copy and keeps a changed
// one.

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { skillsFolder } from "@software-factory/skills";

import { pagesGone } from "../src/upgrade/pages-gone.ts";

const GONE = [
  "docs/red-tests.md",
  "docs/bugs.md",
  "docs/hard-to-see.md",
  "docs/design-rules.md",
  "build/docs/design-rules.md",
  "what-to-look-for.md",
  "showing.md",
  "technical.md",
  "the-app.md",
  "docs/plan.md",
  "support-kobold",
  "rulebook.md",
];

const textsIn = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile() && /\.(md|ts)$/.test(one.name))
    .map((one) => join(one.parentPath, one.name));

test("no text an agent reads, and no code, points to a page that is gone", () => {
  const source = join(import.meta.dirname, "..", "src");
  // The upgrade names the pages it takes out.
  const code = textsIn(source).filter(
    (file) => !file.startsWith(join(source, "upgrade")),
  );
  for (const file of [...textsIn(skillsFolder), ...code]) {
    const text = readFileSync(file, "utf8");
    for (const page of GONE)
      assert.ok(!text.includes(page), `${file} points to ${page}`);
  }
});

// The page as #990 shipped it.
const RED_TESTS = `# Red tests

- Fix the cause. Never loosen or skip a test to get past it.
- Runs alone but not with the others? The computer was probably busy, or two tests want the same thing.
- When main and your work clash, keep what both sides meant.
`;

test("an upgrade removes an unchanged page and keeps a changed one, named", () => {
  const root = mkdtempSync(join(tmpdir(), "pages-gone-"));
  const unchanged = join(root, "build", "docs", "red-tests.md");
  const changed = join(root, "try-it", "docs", "bugs.md");
  const own = join(root, "build", "docs", "our-way.md");
  for (const file of [unchanged, changed, own])
    mkdirSync(join(file, ".."), { recursive: true });
  // Line endings are no change of the team's.
  writeFileSync(unchanged, RED_TESTS.replaceAll("\n", "\r\n"));
  writeFileSync(changed, "# Bugs\n\nAlways try it on a phone.\n");
  writeFileSync(own, "# Our way\n");

  const { done, left } = pagesGone(root);

  assert.equal(existsSync(unchanged), false);
  assert.equal(existsSync(changed), true);
  assert.equal(existsSync(own), true);
  assert.equal(done.length, 1);
  assert.match(done[0] ?? "", /factory\/build\/docs\/red-tests\.md/);
  assert.equal(left.length, 1);
  assert.match(left[0] ?? "", /factory\/try-it\/docs\/bugs\.md/);
  assert.match(left[0] ?? "", /factory\/try-it\/docs\/our-way\.md/);
  assert.deepEqual(pagesGone(root).done, []);
});

test("an unchanged copy of a page now shorter goes, a changed one stays", () => {
  const root = mkdtempSync(join(tmpdir(), "pages-shorter-"));
  const unchanged = join(root, "sieve", "docs", "already-known.md");
  const changed = join(root, "sieve", "docs", "tickets.md");
  for (const file of [unchanged, changed])
    mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(unchanged, ALREADY_KNOWN);
  writeFileSync(changed, "# Tickets\n\nWrite them in Italian.\n");

  const { done, left } = pagesGone(root);

  assert.equal(existsSync(unchanged), false);
  assert.equal(existsSync(changed), true);
  assert.match(done[0] ?? "", /factory\/sieve\/docs\/already-known\.md/);
  assert.match(left[0] ?? "", /goes on replacing Kobble's/);
});

// The page as #921 shipped it.
const ALREADY_KNOWN = `# Is it already known?

- **There is a ticket:** add the signal to it and update the text if it says something new.
- **A card or an exploration is about it:** say so on the ticket and name it, so nobody starts twice.
- **It was fixed:** compare the version the signal came from with what changed since. Put it away only when a change clearly fixes it and is in a version people can use. Name the change.
- **It may be fixed,** or the fix isn't out yet: keep the ticket and say so.
- **The team dismissed it before:** if it's the same request, bring it back as "heard again" and say when it was dismissed. If it's only similar, it's a new ticket.
`;
