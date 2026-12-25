import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild } from "./step-prompts.ts";

test("a product's prepare command runs after the sync, before the agent's first turn, and again for the checks only because its code changed since", async () => {
  const { copy } = await project({ prepare: "npm run make-types" });
  const kept = new Map<number, Kept>([
    [
      2,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
      },
    ],
  ]);
  let seen: string[] = [];
  const { claude } = pretendClaude((options) => {
    if (seen.length === 0) seen = [...ran.checks];
    if (!isBuild(options.prompt)) return "Done.\nSTATUS: done";
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  });
  const ran = setUp(kept, claude, copy, [true, true]);
  ran.work.switch("build", true);
  await settled(ran.work);

  // Installed, then made ready, all before the first turn; the checks run it
  // once more, as the turn changed the product's code (once, not once for
  // each check).
  assert.deepEqual(seen, ["npm ci", "npm run make-types"]);
  assert.equal(
    ran.checks.filter((command) => command === "npm run make-types").length,
    2,
  );
  assert.ok(ran.checks.includes("npm test"));
});
