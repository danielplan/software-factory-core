import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// A build turn is given the card's drawings as files it can open, on a
// board kept on this computer too (it only names them by their path).

test("the builder is told where the card's drawing is, and finds it there", async () => {
  const drawing = "factory/kobble/explorations/X-1/pictures/d1.png";
  const { source, copy } = await project();
  mkdirSync(join(source, drawing, ".."), { recursive: true });
  writeFileSync(join(source, drawing), "drawn");
  const kept = new Map<number, Kept>([
    [
      7,
      {
        title: "Export",
        stage: "todo",
        body: `![The line](${drawing})`,
        comments: [],
      },
    ],
  ]);
  const { claude, prompts } = pretendClaude(() => null);
  const { work } = setUp(kept, claude, copy, [], 1, { project: source });
  work.switch("build", true);
  await settled(work);
  const told = /## The card's pictures[\s\S]*?- “The line”: `([^`]+)`/.exec(
    prompts[0] ?? "",
  );
  assert.ok(told, prompts[0]);
  assert.equal(readFileSync(told[1] ?? "", "utf8"), "drawn");
});
