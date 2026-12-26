import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { expertSwitchSaid } from "../src/upgrade/expert-switch.ts";

const factory = (speakUp: boolean) => {
  const root = mkdtempSync(join(tmpdir(), "expert-switch-"));
  mkdirSync(join(root, "kobble", "reviewers"), { recursive: true });
  writeFileSync(
    join(root, "kobble", "reviewers", "settings.json"),
    JSON.stringify({ speakUp }),
  );
  return root;
};
const page = (root: string) => join(root, "doodle", "docs", "our-way.md");

test("a switch that was off is written down as the team's way, once", () => {
  const root = factory(false);
  try {
    assert.equal(expertSwitchSaid(root).done.length, 1);
    assert.match(readFileSync(page(root), "utf8"), /No Expert before I ask\./);
    assert.deepEqual(expertSwitchSaid(root), { done: [], left: [] });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a team's own page is left to them; a switch that was on says nothing", () => {
  const root = factory(false);
  const on = factory(true);
  try {
    mkdirSync(join(root, "doodle", "docs"), { recursive: true });
    writeFileSync(page(root), "# Our way\n\n- Phone first.\n");
    assert.equal(expertSwitchSaid(root).left.length, 1);
    assert.equal(
      readFileSync(page(root), "utf8"),
      "# Our way\n\n- Phone first.\n",
    );
    assert.deepEqual(expertSwitchSaid(on), { done: [], left: [] });
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(on, { recursive: true, force: true });
  }
});
