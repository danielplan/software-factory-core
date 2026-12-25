// What an agent step is told first.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  firstMessage,
  guideFolderOf,
} from "../src/extensions/factory/builder/first-message.ts";
import { guideFiles } from "../src/skill-folder.ts";

describe("the first message", () => {
  const copy = mkdtempSync(join(tmpdir(), "first-"));
  const own = join(copy, "factory", "build", "docs", "our-way.md");
  mkdirSync(join(own, ".."), { recursive: true });
  writeFileSync(own, "# Our way\n\n- Keep it short.\n");

  const told = firstMessage({
    step: "build",
    card: { number: 7 },
    copy,
    guide: guideFiles(join(copy, "factory"), "build"),
    cardText: "## The card: #7 A thing",
    facts: ["", "## Real AI\n\nIt is there."],
    task: { says: "The tests are red.", page: "docs/red-tests.md" },
    report: "one test failed",
  });

  it("is the step's page, the card and the facts that apply", () => {
    assert.match(told, /You are Bolt\./);
    assert.doesNotMatch(told, /^name: build$/m);
    assert.match(told, /The card: #7 A thing/);
    assert.match(told, /one test failed/);
    assert.match(told, /red-tests\.md`\./);
    assert.match(told, /`ready`, `nothing to do`/);
    assert.match(told, /Real AI/);
  });

  it("writes the pages where the session reads them, the team's own on top", () => {
    const folder = guideFolderOf(copy, "build");
    assert.ok(existsSync(join(folder, "docs", "bugs.md")));
    const ours = guideFiles(join(copy, "factory"), "build").find(
      (one) => one.name === "docs/our-way.md",
    );
    assert.ok(ours);
    assert.equal(ours.own, true);
    assert.match(ours.text, /Keep it short/);
  });
});
