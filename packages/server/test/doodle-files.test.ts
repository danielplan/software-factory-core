// What Doodle works from (card #985): Kobble's files, a project's own over
// them, and which of Kobble's tools goes by which name.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  doodleFiles,
  doodleInstructionFiles,
  ownPagesNow,
} from "../src/extensions/explorations/doodle-files.ts";

test("Doodle reads how it works first, its tools last, with example cards, and Kobble's tool names", () => {
  const names = doodleFiles("/nowhere").map((file) => file.name);
  assert.equal(names[0], "SKILL.md");
  assert.equal(names.at(-1), "tools.md");
  assert.ok(names.includes("docs/in-kobble.md"));
  assert.ok(names.includes("cards/two-answers.html"));
  const text = doodleInstructionFiles("/nowhere");
  assert.match(text, /\*\*run the app\*\* is run_app/);
  assert.match(text, /<!-- SKILL\.md -->/);
});

test("a project's file of the same name replaces Kobble's, and its new file is added", () => {
  const factory = mkdtempSync(join(tmpdir(), "doodle-"));
  try {
    mkdirSync(join(factory, "doodle", "docs"), { recursive: true });
    writeFileSync(join(factory, "doodle", "docs", "our-way.md"), "Draw green.");
    writeFileSync(join(factory, "doodle", "docs", "shops.md"), "About shops.");
    const files = doodleFiles(factory);
    const mine = files.filter((file) => file.own).map((file) => file.name);
    assert.deepEqual(mine, ["docs/our-way.md", "docs/shops.md"]);
    assert.match(doodleInstructionFiles(factory), /Draw green\./);
    // A talk under way gets them too, as they are now.
    assert.match(ownPagesNow(factory).join("\n"), /Draw green\./);
    assert.deepEqual(ownPagesNow("/nowhere"), []);
  } finally {
    rmSync(factory, { recursive: true, force: true });
  }
});

test("Doodle has what the project's kits suggest for later, and where its products are", () => {
  const project = mkdtempSync(join(tmpdir(), "doodle-kits-"));
  const write = (file: string, text: string) => {
    mkdirSync(join(project, file, ".."), { recursive: true });
    writeFileSync(join(project, file), text);
  };
  try {
    const factory = join(project, "factory");
    const products = ["packages/shop"];
    write(
      "factory/factory.json",
      JSON.stringify({ name: "Acme", about: "made up", products }),
    );
    write(
      "packages/shop/product.json",
      JSON.stringify({
        id: "shop",
        name: "Shop",
        kind: "react-web-app",
        about: "x",
        users: [],
      }),
    );
    const text = doodleInstructionFiles(factory);
    assert.match(text, /\*\*Shop\*\*: `packages\/shop`, React web app\./);
    assert.match(text, /React web app: what many products need later/);
    assert.match(text, /better-auth/);
    assert.doesNotMatch(
      doodleInstructionFiles("/nowhere"),
      /what their kits suggest/,
    );
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
