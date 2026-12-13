import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import { withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// The check could not click the main flow through to the end: it says so
// and the card waits for the owner, it never goes to Review as "holds up".
test("a feature check that could not test the feature stops the card for the owner", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      11,
      {
        title: "Untestable",
        stage: "todo",
        body: withPlan("", "The plan."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    if (options.prompt.includes("Your step: Check the feature"))
      return "Couldn't test: Hand off needs a code host and none answered.\nSTATUS: blocked";
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "UNTESTED.md"), "x");
    return "Done.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  assert.equal(prs.made.length, 0);
  assert.notEqual(kept.get(11)?.stage, "review");
  const said = kept.get(11)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(said), "blocked");
  assert.match(said, /Couldn't test/);
});
