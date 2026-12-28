// docs-by-topic: leave as it is (it names the old folders on purpose).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import {
  companySchema,
  designOf,
  designTokens,
  findDesignPages,
} from "../src/index.ts";

// The design pages: where a product's components, colours, words and
// layouts are described, named once in the factory's settings (`design`);
// when none are named, the usual places are looked in.

function project(files: Record<string, string>): string {
  const folder = mkdtempSync(join(tmpdir(), "design-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  return folder;
}

test("the settings take a design list of paths", () => {
  const company = companySchema.parse({
    name: "Acme",
    design: ["docs/reference/design-system.md"],
  });
  assert.deepEqual(company.design, ["docs/reference/design-system.md"]);
  assert.equal(companySchema.parse({ name: "Acme" }).design, undefined);
});

test("pages are found in the usual places: design pages, ui/ and brand/", () => {
  const folder = project({
    "docs/reference/design-system.md": "# Design system",
    "docs/reference/ui/buttons.md": "# Buttons",
    "docs/reference/brand/voice.md": "# Voice",
    "docs/reference/payments.md": "# Payments",
    "docs/how-to/design-a-report.md": "# Design a report",
    "node_modules/pkg/docs/design.md": "# Not ours",
    "src/ui/button.tsx": "export {}",
  });
  assert.deepEqual(findDesignPages(folder), [
    "docs/how-to/design-a-report.md",
    "docs/reference/design-system.md",
    "docs/reference/brand/voice.md",
    "docs/reference/ui/buttons.md",
  ]);
});

test("the whole design/ folder is found, at every depth", () => {
  const folder = project({
    "docs/design/index.md": "# Design",
    "docs/design/components/button.md": "# Button",
    "docs/design/brand/logo.md": "# Logo",
    "docs/features/orders.md": "# Orders",
  });
  assert.deepEqual(findDesignPages(folder), [
    "docs/design/index.md",
    "docs/design/brand/logo.md",
    "docs/design/components/button.md",
  ]);
});

test("a project without such pages finds none", () => {
  assert.deepEqual(findDesignPages(project({ "docs/index.md": "# Hi" })), []);
  assert.deepEqual(findDesignPages(project({})), []);
});

test("the named pages win; none named looks in the usual places", () => {
  const folder = project({
    "docs/design.md": "# Design",
    "docs/look.md": "# Look",
  });
  assert.deepEqual(designOf(folder, { design: ["docs/look.md"] }).pages, [
    "docs/look.md",
  ]);
  assert.deepEqual(designOf(folder, {}).pages, ["docs/design.md"]);
  // An empty list is the team's word that there are none.
  assert.deepEqual(designOf(folder, { design: [] }).pages, []);
});

test("a named page that is gone is left out", () => {
  const folder = project({ "docs/design.md": "# Design" });
  assert.deepEqual(
    designOf(folder, { design: ["docs/design.md", "docs/gone.md"] }).pages,
    ["docs/design.md"],
  );
});

test("tokens are the CSS variables of the named style files, light ones", () => {
  const folder = project({
    "web/theme.css": `
      @import "tailwindcss";
      /* --ignored: red; */
      :root {
        --primary: #3156d8;
        --radius: 10px;
        --font-body: "Inter Variable", system-ui, sans-serif;
      }
      @media (prefers-color-scheme: dark) { :root { --primary: #000000; } }
      .card { --local: 1px; }
    `,
    "docs/design.md": "# Design",
  });
  assert.deepEqual(designTokens(folder, ["docs/design.md", "web/theme.css"]), {
    "--primary": "#3156d8",
    "--radius": "10px",
    "--font-body": "Inter Variable, system-ui, sans-serif",
  });
  assert.deepEqual(designTokens(folder, ["docs/design.md"]), {});
});

test("a token the board would refuse is left out, quote marks are taken off a font", () => {
  const folder = project({
    "web/theme.css": `
      :root {
        --font-name: 'Fira Code', monospace;
        --picture: url(evil.png);
        --back: a\\b;
        --ok: #fff;
      }
    `,
  });
  assert.deepEqual(designTokens(folder, ["web/theme.css"]), {
    "--font-name": "Fira Code, monospace",
    "--ok": "#fff",
  });
});
