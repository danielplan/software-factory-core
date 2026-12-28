import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { checkDocs, GIT } from "../src/index.ts";

// The docs check on small made-up repositories: each problem it must find,
// and the template a new company starts with, which must pass.

const TEMPLATE = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "template",
);

function repository(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "docs-"));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

const INDEX = "# Knowledge base\n\n**Type:** Index · Answers: where?\n";
const page = (kind: string, more = "") =>
  `# A page\n\n**Type:** ${kind} · Answers: what?\n\n${more}\n`;

const messages = async (root: string) =>
  (await checkDocs(root)).map((p) => `${p.file}: ${p.message}`);

test("the template a new company starts with passes every check", async () => {
  assert.deepEqual(await checkDocs(TEMPLATE), []);
});

test("a broken link, a missing heading in another page and a missing file are found, with their line", async () => {
  const root = repository({
    "README.md":
      "# Read me\n\nSee [the guide](docs/guide.md#setting-up) and [gone](docs/gone.md).\n",
    "docs/guide.md": "# Guide\n\n## Installing\n",
  });
  const problems = await checkDocs(root);
  assert.equal(problems.length, 2);
  assert.ok(problems.every((p) => p.file === "README.md" && p.line === 3));
  assert.match(problems[0]?.message ?? "", /setting-up/);
  assert.match(problems[1]?.message ?? "", /gone\.md/);
});

test("a path written in backticks that was moved is found; history, placeholders and commands are not checked", async () => {
  const root = repository({
    "shop/package.json": "{}",
    "shop/src/orders/list.ts": "",
    "README.md":
      "# Read me\n\n`shop/src/orders/` and `shop/src/basket/`, `src/<area>/`, `npm run verify`.\n",
    "shop/README.md":
      "# Shop\n\n`src/orders/list.ts` and `src/orders/gone.ts`\n",
    "factory/hooks.yml": "",
    "factory/AGENTS.md":
      "# Factory\n\nBranch `factory/issue-269`, `proto/X-3-a`, `kobble/upgrade-0.15.9`, `factory/gone.md`.\n",
    "runs/001-start.md": "# Run\n\n`shop/src/basket/`\n",
    "CHANGELOG.md": "# Changes\n\n`shop/src/basket/`\n",
  });
  assert.deepEqual(await messages(root), [
    "factory/AGENTS.md: Path `factory/gone.md` does not exist",
    "README.md: Path `shop/src/basket/` does not exist",
    "shop/README.md: Path `src/orders/gone.ts` does not exist",
  ]);
});

test("a path into docs/ on a page written for a company is looked for in the knowledge bases there are", async () => {
  const root = repository({
    "docs/architecture.md": "# Architecture\n",
    "template/context/index.md": `${INDEX}\n[Decisions](decisions/index.md)\n`,
    "template/context/decisions/index.md": INDEX,
    "skills/plan.md":
      "# Plan\n\n`docs/index.md`, `docs/decisions/` and `docs/gone/`.\n",
  });
  assert.deepEqual(await messages(root), [
    "skills/plan.md: Path `docs/gone/` does not exist",
  ]);
});

test("pages outside the folders, wrong or missing type lines and orphans are found in a context folder", async () => {
  const root = repository({
    "context/index.md": `${INDEX}\n[Guide](guides/guide.md) [Note](note.md) [Misc](misc/page.md) [Ref](features/facts.md)\n`,
    "context/guides/guide.md": page("How-to"),
    "context/note.md": page("Reference"),
    "context/misc/page.md": page("Reference"),
    "context/features/facts.md": page("Explanation"),
    "context/features/plain.md": "# Plain\n\n**Type:** Reference\n",
    "context/built/lonely.md": page("Explanation"),
    "context/sources/2026-01-01-brief.md": "# Brief, as given\n",
  });
  assert.deepEqual(await messages(root), [
    "context/built/lonely.md: Orphan page: no other page links to it",
    'context/features/facts.md: Page in features/ says "**Type:** Explanation", expected "Reference"',
    'context/features/plain.md: Type line without "· Answers: <question>"',
    "context/features/plain.md: Orphan page: no other page links to it",
    "context/misc/page.md: Page outside the knowledge base's folders (use design/, features/, built/, guides/, lessons/ or decisions/)",
    "context/note.md: Page outside the knowledge base's folders (use design/, features/, built/, guides/, lessons/ or decisions/)",
  ]);
});

test("a folder takes each type that fits it, and says which when one does not", async () => {
  const root = repository({
    "context/index.md": `${INDEX}\n[A](built/a.md) [B](built/b.md) [C](guides/c.md) [D](guides/d.md) [E](built/e.md) [F](guides/f.md)\n`,
    "context/built/a.md": page("Explanation"),
    "context/built/b.md": page("Reference"),
    "context/built/e.md": page("How-to"),
    "context/guides/c.md": page("How-to"),
    "context/guides/d.md": page("Tutorial"),
    "context/guides/f.md": "# No type\n",
  });
  assert.deepEqual(await messages(root), [
    'context/built/e.md: Page in built/ says "**Type:** How-to", expected "Explanation" or "Reference"',
    'context/guides/f.md: Page without a "**Type:**" line, expected "How-to" or "Tutorial"',
  ]);
});

test("a page in a folder from before is told its new place", async () => {
  const root = repository({
    "context/index.md": `${INDEX}\n[Web](reference/lessons/web.md) [Release](how-to/release.md)\n`,
    "context/reference/lessons/web.md": page("Reference"),
    "context/how-to/release.md": page("How-to"),
  });
  assert.deepEqual(await messages(root), [
    "context/how-to/release.md: Page in a folder that has moved: it belongs in guides/release.md",
    "context/reference/lessons/web.md: Page in a folder that has moved: it belongs in lessons/web.md",
  ]);
});

test("a decision record needs its name, front matter and MADR headings", async () => {
  const root = repository({
    "company/context/index.md": `${INDEX}\n[Choice](decisions/choice.md)\n`,
    "company/context/decisions/choice.md":
      "---\nstatus: accepted\n---\n\n# A choice\n\n## Considered Options\n",
  });
  assert.deepEqual(await messages(root), [
    "company/context/decisions/choice.md: Decision not named NNNN-title.md (at least four digits, then b, c… for a second one)",
    'company/context/decisions/choice.md: Decision without "date:" front matter',
    'company/context/decisions/choice.md: Decision without "decision-makers:" front matter',
    'company/context/decisions/choice.md: Decision without "## Context and Problem Statement"',
    'company/context/decisions/choice.md: Decision without "## Decision Outcome"',
  ]);
});

test("pages and blueprints say what is true now: no run-diary headings; Markdown outside context only needs good links", async () => {
  const root = repository({
    "context/index.md": `${INDEX}\n## Orders, run 042\n`,
    "shop/BLUEPRINT.md": "# Shop\n\n## Basket since run 007\n",
    "docs/notes.md": "# Notes, without a type line\n\n## Run 003 notes\n",
  });
  assert.deepEqual(await messages(root), [
    'context/index.md: Run-diary heading: "## Orders, run 042" (link the run instead)',
    'shop/BLUEPRINT.md: Run-diary heading: "## Basket since run 007" (link the run instead)',
  ]);
});

test("installed packages and coverage reports are never looked into", async () => {
  const root = repository({
    "README.md": "# Read me\n",
    "node_modules/x/README.md": "[gone](gone.md)",
    "coverage/report.md": "[gone](gone.md)",
  });
  assert.deepEqual(await checkDocs(root), []);
});

test("a folder left out is as if it were not there: its pages and the paths into it are not checked", async () => {
  const root = repository({
    "README.md": "A company's `factory/theme.css` sets its colours.\n",
    "factory/notes.md": "[gone](missing.md)\n",
    "factory/factory.json": "{}\n",
  });
  assert.equal((await checkDocs(root)).length, 2);
  assert.deepEqual(await checkDocs(root, { leftOut: ["factory"] }), []);
});

test("a project's knowledge base keeps its shape: its index and every section's index", async () => {
  // The template, as a project's docs/, has the whole shape.
  assert.deepEqual(
    await checkDocs(join(TEMPLATE, "context"), { knowledgeBase: true }),
    [],
  );
  const root = repository({ "index.md": INDEX });
  const missing = (await checkDocs(root, { knowledgeBase: true }))
    .filter((p) => p.message.startsWith("Missing page of the knowledge base"))
    .map((p) => p.file);
  assert.deepEqual(missing, [
    "built/conventions/index.md",
    "built/index.md",
    "decisions/index.md",
    "features/index.md",
    "guides/index.md",
    "guides/maintain-the-knowledge-base.md",
    "lessons/index.md",
  ]);
});

test("a folder named as a knowledge base keeps its shape and its rules, while the rest of the repository only needs good links", async () => {
  const root = repository({
    "README.md": "# Read me\n\n[Docs](docs/index.md) [Loose](notes/loose.md)\n",
    "notes/loose.md": "# Loose notes, without a type line\n",
    "docs/index.md": `${INDEX}\n[Facts](features/facts.md)\n`,
    "docs/features/facts.md": page("How-to"),
    "docs/built/lonely.md": page("Explanation"),
    "docs/sources/2026-01-01-brief.md": "# Brief\n\n`notes/gone.md`\n",
  });
  const found = (await checkDocs(root, { knowledgeBases: ["docs/"] })).map(
    (p) => `${p.file}: ${p.message}`,
  );
  assert.ok(
    found.includes(
      'docs/features/facts.md: Page in features/ says "**Type:** How-to", expected "Reference"',
    ),
  );
  assert.ok(
    found.includes(
      "docs/built/lonely.md: Orphan page: no other page links to it",
    ),
  );
  assert.ok(
    found.includes(
      "docs/guides/maintain-the-knowledge-base.md: Missing page of the knowledge base's shape: every knowledge base keeps its index and each section's index (take it from the template)",
    ),
  );
  assert.ok(found.every((line) => line.startsWith("docs/")));
  assert.ok(!found.some((line) => line.startsWith("docs/sources/")));
});

test("the template's knowledge base, named inside a repository, passes every check", async () => {
  assert.deepEqual(
    await checkDocs(TEMPLATE, { knowledgeBases: ["context"] }),
    [],
  );
});

test("in a git repository, what git ignores is not checked", async () => {
  const root = repository({
    ".gitignore": "android/build/\n",
    "README.md": "# Read me\n\nSee [gone](docs/gone.md).\n",
    "android/build/notes.md": "# Built\n\nSee [nowhere](nowhere.md).\n",
    "draft.md": "# Draft\n\nSee [also gone](gone.md).\n",
  });
  execFileSync(GIT, ["init", "--quiet"], { cwd: root });
  execFileSync(GIT, ["add", "README.md", ".gitignore"], { cwd: root });
  const found = await messages(root);
  // The tracked page and the new one git would keep are checked.
  assert.ok(found.some((m) => m.startsWith("README.md:")));
  assert.ok(found.some((m) => m.startsWith("draft.md:")));
  // The ignored build output is not.
  assert.ok(!found.some((m) => m.startsWith("android/")));
});

test("a page of history may link to a page taken away since; any other page may not", async () => {
  const link = "# A run\n\nSee [the lesson](../docs/gone.md).\n";
  const root = repository({
    "runs/issue-1.md": link,
    "notes/today.md": link,
  });
  assert.deepEqual(
    (await checkDocs(root)).map((p) => p.file),
    ["notes/today.md"],
  );
});

test("a project in a folder git ignores is still checked", async () => {
  const outer = repository({ ".gitignore": "scratch/\n" });
  execFileSync(GIT, ["init", "-q"], { cwd: outer });
  const inner = join(outer, "scratch");
  mkdirSync(inner);
  writeFileSync(join(inner, "page.md"), "# Page\n\n[gone](gone.md)\n");
  assert.equal((await checkDocs(inner)).length, 1);
});
