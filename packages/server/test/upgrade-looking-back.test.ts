import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { COMPANY_FILE, readCompany } from "@software-factory/core";

import { lookingBackBuiltIn } from "../src/upgrade/looking-back-built-in.ts";

const factory = (extensions: string[]) => {
  const root = mkdtempSync(join(tmpdir(), "looking-back-upgrade-"));
  writeFileSync(
    join(root, COMPANY_FILE),
    JSON.stringify({ name: "Acme", extensions }),
  );
  return root;
};
const installed = (root: string) => {
  const read = readCompany(join(root, COMPANY_FILE));
  assert.ok("company" in read);
  return read.company.extensions;
};
const choice = (root: string) => join(root, "looking-back.json");

test("a team that had Retrospectives keeps its switch, once", () => {
  const root = factory(["signals", "retrospectives"]);
  try {
    assert.equal(lookingBackBuiltIn(root).done.length, 1);
    assert.deepEqual(installed(root), ["signals"]);
    assert.deepEqual(JSON.parse(readFileSync(choice(root), "utf8")), {
      sendToKobble: true,
    });
    assert.deepEqual(lookingBackBuiltIn(root), { done: [], left: [] });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a team that never had it starts with the switch off", () => {
  const root = factory(["signals"]);
  try {
    assert.deepEqual(lookingBackBuiltIn(root), { done: [], left: [] });
    assert.equal(existsSync(choice(root)), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
