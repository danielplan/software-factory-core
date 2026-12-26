import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { KobbleStore, startMemory } from "@software-factory/core";

import {
  houseRulesOf,
  saveHouseRules,
} from "../src/extensions/explorations/expert-files.ts";
import { changeRule } from "../src/extensions/explorations/house-rules.ts";

const temp = mkdtempSync(join(tmpdir(), "memory-rules-"));
after(() => {
  rmSync(temp, { recursive: true, force: true });
});

test("a confirmed house rule is written into the memory, and what the file says holds", () => {
  const factory = join(temp, "factory");
  startMemory(factory);
  const store = new KobbleStore(factory);
  const file = join(factory, "memory", "rules", "house-rules.md");
  const added = new Date().toISOString();
  saveHouseRules(store, {
    rules: [
      {
        id: "H-1",
        by: "screens",
        text: "Phone first",
        state: "proposed",
        from: [],
        added,
      },
    ],
  });
  assert.throws(() => readFileSync(file));
  changeRule(store, { rule: "H-1", act: "confirm" });
  assert.match(readFileSync(file, "utf8"), /^# .*\n\n- Phone first\n$/);

  // Somebody writes one by hand and takes the other out.
  writeFileSync(file, "# Rules\n\nAs agreed.\n\n- One shop for now\n");
  const [byHand, ...more] = houseRulesOf(store).rules;
  assert.equal(more.length, 0);
  assert.equal(byHand?.text, "One shop for now");
  changeRule(store, {
    rule: byHand.id,
    act: "change",
    text: "One shop until spring",
  });
  assert.equal(
    readFileSync(file, "utf8"),
    "# Rules\n\nAs agreed.\n\n- One shop until spring\n",
  );
});
