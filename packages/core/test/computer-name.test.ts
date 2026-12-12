import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { cleanName, computerName } from "../src/index.ts";

function root(text: string) {
  const folder = mkdtempSync(join(tmpdir(), "computer-name-"));
  mkdirSync(join(folder, "settings"));
  writeFileSync(join(folder, "settings", "factory.env"), text);
  return folder;
}

test("the computer's own name, tidied, when Settings gives none", () => {
  assert.equal(
    computerName(root(""), () => "Michele-s-MacBook.local"),
    "Michele s MacBook",
  );
  assert.equal(
    computerName(null, () => "build-box.lan"),
    "build box",
  );
});

test("the name from Settings wins", () => {
  const folder = root("FACTORY_COMPUTER_NAME=Michele's Mac\n");
  assert.equal(
    computerName(folder, () => "x"),
    "Michele's Mac",
  );
});

test("a computer with no name is 'This computer'", () => {
  assert.equal(
    computerName(null, () => ""),
    "This computer",
  );
});

test("a name is one short line with no markup", () => {
  assert.equal(cleanName("a <b>\nc  d"), "a b c d");
  assert.equal(cleanName("x".repeat(100)).length, 40);
});
