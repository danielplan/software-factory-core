import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild, isTry } from "./step-prompts.ts";

// The pull request carries the card's page with its pictures, however many
// jobs it took to get there.

const PICTURE = "factory/runs/issue-2-new.png";
const PAGE = `A greeting on the page.\\n\\n![the greeting](issue-2-new.png)`;

function write(folder: string, path: string): void {
  mkdirSync(join(folder, path, ".."), { recursive: true });
  writeFileSync(join(folder, path), path);
}

test("a job stopped after Implement, gone on in later, opens the pull request with the page and its pictures linked", async () => {
  const { copy } = await project();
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
  let stopped = false;
  const { claude, prompts } = pretendClaude((options) => {
    if (isTry(options.prompt)) {
      if (!stopped) {
        stopped = true;
        return "No.\nSTATUS: failed";
      }
      return "- [x] The page greets.\n\n![the greeting](issue-2-new.png)\nSTATUS: done";
    }
    if (isBuild(options.prompt)) {
      write(options.cwd, "app/HELLO.md");
      write(options.cwd, PICTURE);
      return `${PAGE.replaceAll("\\n", "\n")}\nSTATUS: done`;
    }
    return "Done.\nSTATUS: done";
  });
  const { work, prs, runs } = setUp(kept, claude, copy, [true, true]);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(2);
  assert.ok(card);
  assert.equal(card.stage, "backlog");
  assert.equal(prs.made.length, 0);
  assert.equal(readRuns(runs).at(-1)?.steps.at(-1)?.step, "check-feature");
  // The owner hands it back: the next job goes on at Try it.
  card.stage = "todo";
  await work.refresh();
  await settled(work);

  assert.equal(prompts.filter((p) => isBuild(p)).length, 1);
  const body = prs.made[0]?.body ?? "";
  assert.match(body, /The page greets\./);
  assert.match(body, /issue-2-new\.png/);
  assert.match(body, /blob\/[0-9a-f]{40}\/factory\/runs\/issue-2-new\.png/);
  assert.match(body, /Closes #2\.$/);
});
