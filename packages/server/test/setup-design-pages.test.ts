import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { readCompany } from "@software-factory/core";
import { templateFolder } from "@software-factory/knowledge-base";
import { templatesFolder } from "@software-factory/skills";

import type { Configuration } from "../src/coach/configure.ts";
import { Session } from "../src/session.ts";

// Setup names the product's design pages: those found in the usual places it
// fills in itself; when none are found it says so, so the coach asks the
// owner once; what the owner names must be a file in the project.

function building(files: Record<string, string>) {
  const project = mkdtempSync(join(tmpdir(), "setup-design-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  }
  mkdirSync(join(project, "factory"));
  writeFileSync(
    join(project, "factory", "setup.json"),
    JSON.stringify({
      conversation: "",
      phase: "build",
      messages: [],
      map: { cards: [], links: [] },
    }),
  );
  const session = new Session({
    project,
    available: { extensions: [], kits: [] },
    templates: {
      knowledgeBase: templateFolder,
      agents: join(templatesFolder, "AGENTS.md"),
    },
    onChange: () => {},
    coach: {
      claude: { run: () => Promise.resolve({ ok: true, text: "" }) },
      guide: "Help set up.",
      ideaGuide: "Shape the idea.",
    },
    tools: [],
  });
  const tools = session.coachTools();
  const configure = (asked: Configuration) => {
    assert.ok(tools.configure);
    return tools.configure(asked);
  };
  const design = () => {
    const read = readCompany(join(project, "factory", "factory.json"));
    assert.ok("company" in read);
    return read.company.design;
  };
  return { session, configure, design };
}

test("the pages found in the usual places are named by setup itself", async () => {
  const { session, configure, design } = building({
    "docs/reference/design-system.md": "# Design system",
    "docs/reference/ui/buttons.md": "# Buttons",
    "docs/reference/payments.md": "# Payments",
  });
  try {
    const said = await configure({ project: { name: "Shop" } });
    assert.match(
      said,
      /Named the design pages: docs\/reference\/design-system\.md/,
    );
    assert.deepEqual(design(), [
      "docs/reference/design-system.md",
      "docs/reference/ui/buttons.md",
    ]);
  } finally {
    session.close();
  }
});

test("none found: setup says to ask the owner once, and keeps what they name", async () => {
  const { session, configure, design } = building({
    "docs/notes.md": "# Notes",
    "web/brand.md": "# The look",
    "web/theme.css": ":root { --primary: #123456; }",
  });
  try {
    const said = await configure({ project: { name: "Shop" } });
    assert.match(said, /No design pages found.*ask the owner once/);
    assert.equal(design(), undefined);
    await assert.rejects(
      configure({ design: ["web/gone.md"] }),
      /web\/gone\.md is not a file in the project/,
    );
    const named = await configure({
      design: ["web/brand.md", "web/theme.css"],
    });
    assert.match(
      named,
      /Named the design pages: web\/brand\.md, web\/theme\.css/,
    );
    assert.deepEqual(design(), ["web/brand.md", "web/theme.css"]);
    // Named once, never filled in again; an empty list says there are none.
    assert.doesNotMatch(await configure({ tracker: "none" }), /design pages/);
    await configure({ design: [] });
    assert.deepEqual(design(), []);
  } finally {
    session.close();
  }
});
