import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";

import { cardPageSaid } from "../src/upgrade/card-page-said.ts";
import { MIGRATIONS } from "../src/upgrade/migrations.ts";

// 0.16.8: the ground rules ask for the card's page, not a run file.

function rules(t: TestContext, text: string): string {
  const root = mkdtempSync(join(tmpdir(), "card-page-said-"));
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  writeFileSync(join(root, "AGENTS.md"), text);
  return root;
}

const read = (root: string) => readFileSync(join(root, "AGENTS.md"), "utf8");

test("the template's own sentences are changed, once", (t) => {
  assert.ok(MIGRATIONS.some((one) => one.version === "0.16.8"));
  const root = rules(
    t,
    "It opens a run file named after its card, `runs/issue-<card number>-short-name.md` (no card, no run) and routes through.\nWrite it under Open or the run's Later section before a run is called done.\nSay why in the run.\n",
  );
  assert.equal(cardPageSaid(root).done.length, 1);
  assert.deepEqual(cardPageSaid(root), { done: [], left: [] });
  assert.match(read(root), /gives every card one page/);
  assert.match(read(root), /on the card's page before the work is called done/);
});

test("the team's own words asking for a run file are left to them", (t) => {
  const own = "Always open a run file first.\n";
  const root = rules(t, own);
  assert.equal(cardPageSaid(root).left.length, 1);
  assert.equal(read(root), own);
});
