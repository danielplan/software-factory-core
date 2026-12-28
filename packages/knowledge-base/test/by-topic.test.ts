// docs-by-topic: leave as it is (it names the old folders on purpose).
import assert from "node:assert/strict";
import { test } from "node:test";

import { byTopic, KEEP_MARK } from "../src/by-topic/by-topic.ts";

// A project's docs/ sorted by topic instead of by kind: what moves, and what
// each file that points at it says then. Files are given as path and text.

const TEMPLATE = "# New template\n\n**Type:** Index · Answers: where?\n";

function sorted(files: Record<string, string | Buffer>) {
  const plan = byTopic({
    files: Object.keys(files),
    read: (file) => Buffer.from(files[file] ?? ""),
    template: () => TEMPLATE,
  });
  const old = new Map([...plan.moved].map(([from, to]) => [to, from]));
  return {
    plan,
    text: (file: string) =>
      plan.texts.get(file) ??
      Buffer.from(files[old.get(file) ?? file] ?? "").toString(),
  };
}

const page = (title: string, trail: string, body = "") =>
  `# ${title}\n\n${trail}\n\n**Type:** Reference · Answers: what?\n\n${body}\n`;
const TOP = "# Docs\n\n**Type:** Index · Answers: where?\n";

test("every file moves with its folder, pictures too, and what stays is left alone", () => {
  const { plan } = sorted({
    "docs/index.md": TOP,
    "docs/reference/ui/button.md": "# Button\n",
    "docs/reference/brand/logo.png": Buffer.from([137, 80, 0, 1]),
    "docs/reference/features/cart.md": "# Cart\n",
    "docs/reference/lessons/a/b.md": "# B\n",
    "docs/reference/api.md": "# API\n",
    "docs/explanation/why.md": "# Why\n",
    "docs/how-to/run.md": "# Run\n",
    "docs/tutorials/first.md": "# First\n",
    "docs/decisions/0001-a.md": "# A\n",
  });
  assert.deepEqual(Object.fromEntries(plan.moved), {
    "docs/reference/ui/button.md": "docs/design/button.md",
    "docs/reference/brand/logo.png": "docs/design/brand/logo.png",
    "docs/reference/features/cart.md": "docs/features/cart.md",
    "docs/reference/lessons/a/b.md": "docs/lessons/a/b.md",
    "docs/reference/api.md": "docs/built/api.md",
    "docs/explanation/why.md": "docs/built/why.md",
    "docs/how-to/run.md": "docs/guides/run.md",
    "docs/tutorials/first.md": "docs/guides/first.md",
  });
  assert.equal(plan.texts.size, 0);
});

test("links and pictures follow, in moved pages and in those that link to them, with anchors, titles and folders", () => {
  const { text } = sorted({
    "README.md":
      '[ui](docs/reference/ui/button.md#sizes "The button"), [all](./docs/reference/ui/), <img src="docs/reference/brand/a%20b.png">, [out](https://example.com/docs/reference/x.md)\n\n[ref]: docs/how-to/run.md\n',
    "docs/index.md": `${TOP}\n[![Logo](reference/brand/a%20b.png)](explanation/why.md)\n`,
    "docs/reference/ui/button.md":
      "[why](../../explanation/why.md) [code](../../../src/b.ts) [logo](<../brand/a b.png>) [here](#sizes)\n\n```md\n[example](../../explanation/why.md)\n```\n",
    "docs/reference/brand/a b.png": Buffer.from([0]),
    "docs/explanation/why.md": "[gone](../reference/never-there.md)\n",
    "docs/how-to/run.md": "# Run\n",
    "src/b.ts": "",
  });
  assert.equal(
    text("README.md"),
    '[ui](docs/design/button.md#sizes "The button"), [all](./docs/design/), <img src="docs/design/brand/a%20b.png">, [out](https://example.com/docs/reference/x.md)\n\n[ref]: docs/guides/run.md\n',
  );
  assert.match(
    text("docs/index.md"),
    /\[!\[Logo\]\(design\/brand\/a%20b\.png\)\]\(built\/why\.md\)/,
  );
  assert.equal(
    text("docs/design/button.md"),
    "[why](../built/why.md) [code](../../src/b.ts) [logo](<brand/a b.png>) [here](#sizes)\n\n```md\n[example](../../explanation/why.md)\n```\n",
  );
  // A link that led nowhere still says what it meant.
  assert.equal(text("docs/built/why.md"), "[gone](never-there.md)\n");
});

test("paths written in code, settings and pages follow, and only those of the project's docs/", () => {
  const before = [
    "// docs/reference/ui/index.md, see docs/how-to/run.md.",
    '"design": ["docs/reference/ui/index.md", "docs/reference/brand/"]',
    '@source "../docs/reference/ui/**/*.md";',
    "$FACTORY_PROJECT/docs/explanation/why.md:12",
    '{"text":"one\\ndocs/tutorials/first.md"}',
    "docs/reference/features/<feature>.md and docs/reference",
  ].join("\n");
  const kept = [
    "packages/x/docs/reference/a.md node_modules/y/docs/how-to/b.md",
    "docs/references/a.md docs/reference.md docs/how-to-start/x mydocs/reference/a.md",
    "https://example.com/docs/reference/a.md src/how-to/x reference/a.md",
    "docs/reference/*.md docs/reference/{ui,brand}/x.md docs/reference/<kind>/",
  ].join("\n");
  const { text } = sorted({
    "docs/reference/ui/index.md": "# UI\n",
    "src/a.ts": before,
    "src/b.ts": kept,
  });
  assert.equal(
    text("src/a.ts"),
    [
      "// docs/design/index.md, see docs/guides/run.md.",
      '"design": ["docs/design/index.md", "docs/design/brand/"]',
      '@source "../docs/design/**/*.md";',
      "$FACTORY_PROJECT/docs/built/why.md:12",
      '{"text":"one\\ndocs/guides/first.md"}',
      "docs/features/<feature>.md and docs/built",
    ].join("\n"),
  );
  assert.equal(text("src/b.ts"), kept);
});

test("a folder with a docs/ of its own means that one", () => {
  const { text } = sorted({
    "docs/reference/a.md": "# A\n",
    "examples/shop/docs/reference/a.md": "# A\n",
    "examples/shop/README.md":
      "`docs/reference/a.md`, not `../../docs/reference/a.md`",
  });
  assert.equal(
    text("examples/shop/README.md"),
    "`docs/reference/a.md`, not `../../docs/built/a.md`",
  );
});

test("a path that goes on in the next line is left to a person", () => {
  const css = "/* As the guide says (docs/reference/\n   ui/move.md). */";
  const { plan } = sorted({
    "a.css": css,
    "docs/reference/ui/move.md": "# Move\n",
  });
  assert.equal(plan.texts.has("a.css"), false);
  assert.deepEqual([...plan.named], [["a.css", [1]]]);
});

test("a project in a folder of a repository leaves links to the docs around it", () => {
  const readme =
    "[theirs](../../docs/how-to/run.md) `../docs/how-to/run.md` [ours](docs/how-to/run.md)\n";
  const { text } = sorted({
    "README.md": readme,
    "docs/how-to/run.md": "# Run\n",
  });
  assert.equal(
    text("README.md"),
    readme.replace("(docs/how-to", "(docs/guides"),
  );
});

test("inside docs/, a path in backticks from docs/ or from the page follows; the old folder alone is left to a person", () => {
  const { plan, text } = sorted({
    "docs/index.md": `${TOP}\n\`reference/features/\`, \`how-to/<task>.md\`, \`reference/\`\n`,
    "docs/reference/api.md": "See `features/cart.md` and `../how-to/run.md`.\n",
    "docs/reference/features/cart.md": "# Cart\n",
    "docs/how-to/run.md": "# Run\n",
  });
  assert.match(
    text("docs/index.md"),
    /`features\/`, `guides\/<task>\.md`, `reference\/`/,
  );
  assert.equal(
    text("docs/built/api.md"),
    "See `features/cart.md` and `../guides/run.md`.\n",
  );
  assert.deepEqual([...plan.named], [["docs/index.md", [5]]]);
});

test("a path that would read as one of docs/ now is written in full, or left to a person", () => {
  const { plan, text } = sorted({
    "docs/reference/features/cart.md":
      "`features/cart/sum.ts` `features/x/y`\n",
    "apps/web/features/cart/sum.ts": "",
  });
  assert.equal(
    text("docs/features/cart.md"),
    "`apps/web/features/cart/sum.ts` `features/x/y`\n",
  );
  assert.deepEqual([...plan.named], [["docs/features/cart.md", [1]]]);
});

test("the trail is written from the new place, with a page's own words and what it adds", () => {
  const { text } = sorted({
    "docs/index.md": TOP,
    "docs/explanation/index.md": page("Explanation", "[Home](../index.md)"),
    "docs/reference/index.md": page("Reference", "[Home](../index.md)"),
    "docs/reference/api.md": page(
      "API",
      "[Home](../index.md) · [Reference](index.md)",
    ),
    "docs/reference/ui/index.md": page(
      "How it looks",
      "[Home](../../index.md) · [Reference](../index.md)",
    ),
    "docs/reference/ui/parts/button.md": page(
      "Button",
      "[Home](../../../index.md) · [Reference](../../index.md) · [UI guide](../index.md) · [Colours](../../brand/colours.md)",
    ),
    "docs/reference/brand/colours.md": page(
      "Colours",
      "[Home](../../index.md) · [Reference](../index.md)",
    ),
    "docs/reference/none.md": "# No trail\n\n[A link](index.md) in words.\n",
  });
  const trail = (file: string) => text(file).split("\n")[2];
  assert.equal(
    trail("docs/built/api.md"),
    "[Home](../index.md) · [How it's built](index.md)",
  );
  assert.equal(trail("docs/design/index.md"), "[Home](../index.md)");
  assert.equal(
    trail("docs/design/parts/button.md"),
    "[Home](../../index.md) · [UI guide](../index.md) · [Colours](../brand/colours.md)",
  );
  assert.equal(
    trail("docs/design/brand/colours.md"),
    "[Home](../../index.md) · [How it looks](../index.md)",
  );
  assert.equal(trail("docs/built/none.md"), "[A link](index.md) in words.");
});

test("two section indexes become one page: the first, then what the second says; links to either lead there", () => {
  const { plan, text } = sorted({
    "README.md":
      "[a](docs/reference/index.md) [b](docs/explanation/index.md)\n",
    "docs/index.md": TOP,
    "docs/explanation/index.md":
      "# Explanation\n\n[Home](../index.md)\n\n**Type:** Index · Answers: why?\n\n- [Why](why.md)\n",
    "docs/explanation/why.md": "# Why\n",
    "docs/reference/index.md":
      "# Reference\n\n[Home](../index.md)\n\n**Type:** Index · Answers: a long\nquestion?\n\n## The parts\n\n- [UI](ui/index.md)\n",
    "docs/reference/ui/index.md": "# UI\n",
    "docs/how-to/index.md": "# Our recipes\n\n- [Run](run.md)\n",
    "docs/tutorials/index.md": "# Tutorials\n\n- [First](first.md)\n",
  });
  assert.equal(
    text("docs/built/index.md"),
    "# How it's built\n\n[Home](../index.md)\n\n**Type:** Index · Answers: why?\n\n- [Why](why.md)\n\n## Reference\n\n### The parts\n\n- [UI](../design/index.md)\n",
  );
  // A title of the team's own stays.
  assert.equal(
    text("docs/guides/index.md"),
    "# Our recipes\n\n- [Run](run.md)\n\n## Tutorials\n\n- [First](first.md)\n",
  );
  assert.equal(
    text("README.md"),
    "[a](docs/built/index.md) [b](docs/built/index.md)\n",
  );
  assert.deepEqual(
    plan.gone.toSorted((a, b) => a.localeCompare(b)),
    ["docs/reference/index.md", "docs/tutorials/index.md"],
  );
});

const MARK =
  "<!-- Written from the pages by `npx software-factory check-docs --write`: the order is kept, a new page goes last. -->";
const answered = (title: string) =>
  `# ${title}\n\n**Type:** Explanation · Answers: what is ${title}?\n`;

test("two overviews become one that lists the pages of both", () => {
  const { text } = sorted({
    "docs/explanation/index.md": `# Explanation\n\n${MARK}\n\n- [Why](why.md)\n`,
    "docs/explanation/why.md": answered("Why"),
    "docs/reference/index.md": `# Reference\n\nFacts only.\n\n${MARK}\n\n- [API](api.md)\n`,
    "docs/reference/api.md": answered("API"),
  });
  assert.equal(
    text("docs/built/index.md"),
    `# How it's built\n\n${MARK}\n\n- [Why](why.md): what is Why?\n- [API](api.md): what is API?\n\n## Reference\n\nFacts only.\n`,
  );
});

test("two pages for one place both stay, the later one under a name of its own; links follow each", () => {
  const { plan, text } = sorted({
    "docs/index.md":
      "[a](reference/ui/colours.md) [b](reference/design/colours.md)\n",
    "docs/reference/ui/colours.md": "# One\n",
    "docs/reference/design/colours.md": "# Two\n",
    "docs/reference/design/index.md": "# Design\n\nThe second.\n",
    "docs/reference/ui/index.md": "# UI\n\nThe first.\n",
    "docs/explanation/api.md": "# Why\n",
    "docs/reference/api.md": "# What\n",
    "docs/built/api-from-reference.md": "# Taken\n",
  });
  assert.deepEqual(plan.renamed, [
    {
      from: "reference/api.md",
      wanted: "built/api.md",
      to: "built/api-from-reference-2.md",
    },
    {
      from: "reference/design/colours.md",
      wanted: "design/colours.md",
      to: "design/colours-from-design.md",
    },
  ]);
  assert.equal(
    text("docs/index.md"),
    "[a](design/colours.md) [b](design/colours-from-design.md)\n",
  );
  assert.equal(
    text("docs/design/index.md"),
    "# UI\n\nThe first.\n\n## Design\n\nThe second.\n",
  );
});

test("sources, lock files, pictures and files that ask for it are never changed", () => {
  const words = "docs/reference/a.md";
  const { plan } = sorted({
    "docs/reference/a.md": "# A\n",
    "docs/sources/b.md": `[a](../reference/a.md) ${words}`,
    "package-lock.json": words,
    "yarn.lock": words,
    "a.png": Buffer.from(`\0${words}`),
    "latin.txt": Buffer.from([0xe9, ...Buffer.from(` ${words}`)]),
    "old.ts": `// ${KEEP_MARK}\n// ${words}`,
  });
  assert.deepEqual([...plan.texts], []);
});

test("what still names an old folder is said, but not in history", () => {
  const { plan } = sorted({
    "docs/reference/ui/a.md": "# A\n",
    "docs/decisions/0001-a.md": "In `reference/` once.\n",
    "CHANGES.md": "Moved `reference/`.\n",
    "AGENTS.md": "Facts are in `reference/`.\n",
    "src/a.ts":
      'join(DOCS, "reference/ui");\njoin("docs", "reference");\nx("reference/none");\n`${HOST}/docs/reference/ui`;\n',
    "skills/x/SKILL.md": "Read `reference/ui/`.\n",
    "skills/x/reference/ui/b.md": "",
  });
  assert.deepEqual(Object.fromEntries(plan.named), {
    "AGENTS.md": [1],
    "src/a.ts": [1, 2, 4],
  });
});

test("a branch from before the move: its pages in old folders follow, and pages git moved get their links right", () => {
  const { plan, text } = sorted({
    "docs/index.md": TOP,
    "docs/built/index.md":
      "# How it's built\n\n- [Why](why.md)\n\n## Reference\n\n- [API](api.md)\n",
    "docs/built/api.md": "# API\n",
    "docs/built/why.md": "# Why\n",
    // Main took this one away; the branch had a line more in it.
    "docs/reference/index.md":
      "# Reference\n\n- [API](api.md)\n- [New](new.md)\n",
    // Git put a new page of docs/reference/ beside the sections.
    "docs/new.md": page("New", "[Docs](../index.md) · [Reference](index.md)"),
    // Git moved this one, with the branch's words.
    "docs/features/cart.md": page(
      "Cart",
      "[Docs](../../index.md) · [Reference](../index.md)",
      "[api](../api.md) [run](../../how-to/run.md)",
    ),
    "docs/guides/run.md": "# Run\n",
    // The same words as the page that is there already.
    "docs/how-to/run.md": "# Run\n",
  });
  assert.deepEqual([...plan.moved], [["docs/new.md", "docs/built/new.md"]]);
  assert.deepEqual(
    plan.gone.toSorted((a, b) => a.localeCompare(b)),
    ["docs/how-to/run.md", "docs/reference/index.md"],
  );
  assert.equal(
    text("docs/built/index.md"),
    "# How it's built\n\n- [Why](why.md)\n\n## Reference\n\n- [API](api.md)\n- [New](new.md)\n",
  );
  assert.match(
    text("docs/built/new.md"),
    /^\[Docs\]\(\.\.\/index\.md\) · \[How it's built\]\(index\.md\)$/m,
  );
  assert.match(text("docs/features/cart.md"), /^\[Docs\]\(\.\.\/index\.md\)$/m);
  assert.match(
    text("docs/features/cart.md"),
    /\[api\]\(\.\.\/built\/api\.md\) \[run\]\(\.\.\/guides\/run\.md\)/,
  );
});

test("the old template's sentence in the ground rules gives way to the new one", () => {
  const { text } = sorted({
    "docs/reference/a.md": "# A\n",
    "factory/AGENTS.md": [
      "- `docs/index.md` is the knowledge base's entry point, organised with Diátaxis:",
      "`tutorials/` (learn by doing), `how-to/` (steps for a task),",
      "`reference/` (the products, `features/` one page per product feature,",
      "`conventions/` one page per kind of product, `lessons/` sorted the same way),",
      "`explanation/` (product intent and system context). Ours.\n",
    ].join(" "),
  });
  assert.match(
    text("factory/AGENTS.md"),
    /one folder per topic: `design\/`.*`lessons\/` \(traps to avoid\)\. Ours\.$/m,
  );
});
