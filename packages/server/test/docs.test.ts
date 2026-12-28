import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { pageWords } from "../src/docs/page-words.ts";
import { docsRoutes } from "../src/docs/routes.ts";
import type { DocsList } from "../src/docs/read.ts";
import { NotFound } from "../src/refused.ts";

// What Kobble's Docs page reads from a project's docs/.

function project(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "docs-page-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const list = (root: string) =>
  docsRoutes(root)["GET /api/docs"]?.({}, address("")) as DocsList;
const page = (root: string, path: string) =>
  docsRoutes(root)["GET /api/docs/page"]?.({}, address(path));
const address = (path: string) =>
  new URL(`http://x/api/docs/page?path=${encodeURIComponent(path)}`);

const FACTORY = {
  "docs/guides/index.md":
    "# Guides\n\n**Type:** Index · Answers: which page has the steps?\n\n- [Release it](release.md): how.\n- [Add a kit](add-a-kit.md): how.\n",
  "docs/guides/add-a-kit.md": "# Add a kit to the factory\n",
  "docs/guides/release.md":
    "# Make a release\n\n[Knowledge base](../index.md)\n\n**Type:** How-to · Answers: how does a `release`\ngo out?\n\nText.\n",
  "docs/decisions/0001-one.md":
    "---\nstatus: superseded by 0002\ndate: 2026-01-02\n---\n\n# One\n",
  "docs/design/components/button.md":
    "# Button\n\n**Use it for:** Any press that does\nsomething.\n\n```tsx example: Dark\n<Button>Go</Button>\n```\n\n```tsx not: Two\n<Button>Go</Button>\n```\n",
};

test("the list says each page's title, answer, part and place in its folder", () => {
  const { pages, drawn } = list(project(FACTORY));
  assert.equal(drawn, false);
  const of = (path: string) => {
    const found = pages.find((one) => one.path === path);
    assert.ok(found, path);
    return found;
  };
  const release = of("guides/release");
  assert.equal(release.title, "Make a release");
  assert.equal(release.name, "Release it");
  assert.equal(release.about, "How does a release go out?");
  assert.equal(release.part, "guides");
  assert.ok(release.order < of("guides/add-a-kit").order);
  assert.equal(of("decisions/0001-one").status, "superseded by 0002");
  assert.equal(of("decisions/0001-one").date, "2026-01-02");
  const button = of("design/components/button");
  assert.equal(button.part, "design");
  assert.equal(button.use, "Any press that does something.");
  assert.deepEqual(button.samples, ["<Button>Go</Button>"]);
});

test("Kobble's own docs say they can be drawn", () => {
  const own = { "package.json": '{"name":"software-factory-core"}' };
  assert.equal(list(project({ ...FACTORY, ...own })).drawn, true);
});

test("a project with no docs has an empty list", () => {
  assert.deepEqual(list(project({ "README.md": "# Us" })).pages, []);
});

test("one page is the file as it is written, read again after a change", () => {
  const root = project(FACTORY);
  const first = page(root, "guides/release") as { markdown: string };
  assert.equal(first.markdown, FACTORY["docs/guides/release.md"]);
  writeFileSync(join(root, "docs/guides/release.md"), "# New\n");
  assert.deepEqual(page(root, "guides/release"), {
    path: "guides/release",
    markdown: "# New\n",
  });
});

test("a page that is gone, and a path outside docs/, are not there", () => {
  const root = project({ ...FACTORY, "secret.md": "# Secret" });
  for (const path of ["guides/gone", "../secret", "/etc/passwd", ""])
    assert.throws(() => page(root, path), NotFound, path);
});

test("a link out of docs/ is neither listed nor read", () => {
  const outside = project({ "private/notes.md": "# Private" });
  const root = project(FACTORY);
  symlinkSync(join(outside, "private"), join(root, "docs/linked"));
  symlinkSync(
    join(outside, "private/notes.md"),
    join(root, "docs/guides/notes.md"),
  );
  const paths = list(root).pages.map((one) => one.path);
  assert.ok(!paths.some((path) => /notes/.test(path)));
  assert.throws(() => page(root, "linked/notes"), NotFound);
  assert.throws(() => page(root, "guides/notes"), NotFound);
});

test("a lesson's card says its first bold words, not the page's head", () => {
  const words = pageWords(
    [
      "# Lessons on rows",
      "",
      "**Type:** Reference · Answers: what of [its page](a.md)?",
      "",
      "- **A row moves.** Keep it.",
    ].join("\n"),
    "lessons/rows",
  );
  assert.equal(words.lead, "A row moves.");
  assert.equal(words.about, "What of its page?");
});
