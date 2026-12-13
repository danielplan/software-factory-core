import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { designWords } from "../src/extensions/explorations/design-words.ts";
import {
  codeMaps,
  doodleSeesProduct,
} from "../src/extensions/explorations/product-picture.ts";

// How the product looks, in Doodle's (and the maker's) instructions: the
// design pages the factory names, else those found in the usual places, and
// the product's design tokens from the style files named there.

function factory(design?: string[]) {
  const project = mkdtempSync(join(tmpdir(), "design-words-"));
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  };
  write(
    "factory/factory.json",
    JSON.stringify({
      name: "Co",
      tracker: "none",
      ...(design ? { design } : {}),
    }),
  );
  write("docs/reference/design-system.md", "Intro\n# The design system\n");
  write("docs/reference/ui/buttons.md", "# Buttons\n");
  write("docs/reference/payments.md", "# Payments\n");
  write("web/theme.css", ":root { --primary: #3156d8; --radius: 8px; }");
  return { project, root: join(project, "factory") };
}

test("the pages the factory names reach Doodle's instructions, with their titles", () => {
  const { project, root } = factory([
    "docs/reference/ui/buttons.md",
    "web/theme.css",
  ]);
  const words = designWords(root, project);
  assert.match(words, /## How the product looks/);
  assert.match(words, /- docs\/reference\/ui\/buttons\.md: Buttons/);
  assert.doesNotMatch(words, /design-system|payments/);
});

test("the design tokens of the named style files are told too", () => {
  const { project, root } = factory([
    "docs/reference/design-system.md",
    "web/theme.css",
  ]);
  const words = designWords(root, project);
  assert.match(words, /--primary: #3156d8/);
  assert.match(words, /--radius: 8px/);
});

test("pages not named are proposed from the usual places", () => {
  const { project, root } = factory();
  const words = designWords(root, project);
  assert.match(words, /docs\/reference\/design-system\.md: The design system/);
  assert.match(words, /docs\/reference\/ui\/buttons\.md: Buttons/);
  assert.doesNotMatch(words, /payments/);
});

test("none named, none found: nothing is said", () => {
  const { project, root } = factory([]);
  assert.equal(designWords(root, project), "");
  assert.equal(designWords("", mkdtempSync(join(tmpdir(), "no-docs-"))), "");
});

test("the maker is told to read them before it builds", () => {
  const { project, root } = factory(["docs/reference/design-system.md"]);
  const maps = codeMaps(root, project);
  assert.match(maps, /## How the product looks/);
  assert.match(maps, /design-system\.md: The design system/);
});

test("with many tokens the fonts and corners are told first, the colours up to a short list", () => {
  const { project, root } = factory(["web/many.css"]);
  const colours = Array.from(
    { length: 50 },
    (_, n) => `--colour-${String(n)}: #00000${String(n % 10)};`,
  ).join(" ");
  writeFileSync(
    join(project, "web", "many.css"),
    `:root { ${colours} --font-body: Inter; --radius: 6px; }`,
  );
  const line = designWords(root, project).split("\n").at(-1) ?? "";
  assert.match(line, /^--font-body: Inter; --radius: 6px; --colour-0/);
  assert.equal(line.split("; ").length, 30);
});

test("Doodle sees the product and how it looks at each turn", () => {
  const { project, root } = factory(["docs/reference/design-system.md"]);
  const seen = doodleSeesProduct(root, project);
  assert.match(seen, /## The product/);
  assert.match(seen, /## How the product looks/);
  assert.ok(seen.indexOf("## The product") < seen.indexOf("## How the"));
});
