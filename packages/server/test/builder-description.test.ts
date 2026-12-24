import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import { callFinish, found } from "./pretend-finish.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { proven } from "./check-stage.ts";

// The pull request says what was built and shows it, however many jobs it
// took to get there.

const DESCRIPTION = "Added a greeting to the page.";
const BEFORE = "factory/runs/issue-2-old.png";
const AFTER = "factory/runs/issue-2-new.png";
const CHECKED = "factory/runs/issue-2-checked.png";

function aCard(): Map<number, Kept> {
  return new Map<number, Kept>([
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
}

function write(folder: string, path: string): void {
  mkdirSync(join(folder, path, ".."), { recursive: true });
  writeFileSync(join(folder, path), path);
}

// The agent: Implement builds and finishes with its pictures; the check
// takes its own picture. `stopAt`: the check is refused a tool once.
function agent(stopAt: { check: boolean }) {
  const refused: string[] = [];
  const stage = pretendClaude((options) => {
    if (options.prompt.includes("you did not build this")) {
      if (stopAt.check) {
        stopAt.check = false;
        return "No Proof yet.\nSTATUS: failed";
      }
      write(options.cwd, CHECKED);
      return found({
        promises: [proven("The page greets.", { screenshots: [CHECKED] })],
      });
    }
    if (options.prompt.includes("building card")) {
      write(options.cwd, "app/HELLO.md");
      write(options.cwd, BEFORE);
      write(options.cwd, AFTER);
    }
    return "Built.";
  });
  const run = stage.claude.run.bind(stage.claude);
  stage.claude.run = async (options) => {
    const done = await run(options);
    if (options.prompt.includes("you did not build this")) return done;
    if (!options.prompt.includes("building card"))
      return { ...done, text: "Done.\nSTATUS: done" };
    const args = { result: "done", description: DESCRIPTION };
    refused.push(
      (await callFinish(options, {
        ...args,
        pictures: [
          { path: "factory/runs/none.png", caption: "Gone", kind: "after" },
        ],
      })) ?? "",
    );
    await callFinish(options, {
      ...args,
      pictures: [
        { path: BEFORE, caption: "No greeting", kind: "before", group: "page" },
        { path: AFTER, caption: "A greeting", kind: "after", group: "page" },
      ],
    });
    // No STATUS line: it finished itself.
    return { ...done, text: "Finished." };
  };
  return { ...stage, refused };
}

test("a job stopped after Implement, gone on in later, opens the pull request with the whole description and its pictures", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude, prompts, refused } = agent({ check: true });
  const { work, prs, runs } = setUp(kept, claude, copy, [true, true]);
  work.switch("build", true);
  await settled(work);
  const card = kept.get(2);
  assert.ok(card);
  assert.equal(card.stage, "backlog");
  assert.match(
    refused[0] ?? "",
    /`factory\/runs\/none.png` is not in your copy/,
  );
  assert.equal(prs.made.length, 0);
  // The owner hands it back: the next job goes on at the check.
  assert.equal(readRuns(runs).at(-1)?.steps.at(-1)?.step, "check-feature");
  card.stage = "todo";
  await work.refresh();
  await settled(work);

  assert.equal(prompts.filter((p) => p.includes("building card")).length, 1);
  const body = prs.made[0]?.body ?? "";
  assert.ok(
    body.startsWith(`${DESCRIPTION}\n\n## What changed on screen`),
    body,
  );
  assert.match(body, /\| Before \| After \|/);
  assert.match(body, /issue-2-old\.png.*issue-2-new\.png/);
  assert.match(body, /## Proof\n\n1\. \*\*The page greets\.\*\*/);
  assert.match(body, /issue-2-checked\.png/);
  assert.doesNotMatch(body, /<details>/);
  assert.match(body, /Closes #2\.$/);
});

test("a build that gives no pictures data still gets its pull request, its pictures folded", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    if (options.prompt.includes("building card")) {
      write(options.cwd, "app/HELLO.md");
      write(options.cwd, AFTER);
    }
    return "Done.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, [true]);
  work.switch("build", true);
  await settled(work);
  const body = prs.made[0]?.body ?? "";
  assert.ok(body.startsWith("Done."), body);
  assert.match(body, /<summary>More pictures \(1\)<\/summary>/);
  assert.match(body, /!\[Picture 1\]\(.*issue-2-new\.png\?raw=true\)/);
});
