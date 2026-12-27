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

// Issues #411, #413, #423, #430: what a turn is told about its shell.
test("each builder turn's prompt says the shell's limit and the interpreters here", async () => {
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
  const { claude, prompts } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, [true]);
  work.switch("build", true, "by the test");
  await settled(work);
  const turns = prompts.filter((p) => /## Your answer/.test(p));
  assert.ok(turns.length > 0);
  for (const prompt of turns) {
    assert.match(
      prompt,
      /## Your shell\n\nA command may run for up to 10 minutes/,
    );
    assert.match(prompt, /pass a longer `timeout`/);
    assert.match(prompt, /Programs that run on this computer: .*`node`/);
  }
});

// Issue #1116: a call longer than the browser allows loses the open page.
test("a turn with a browser is told how long one browser call may take", async () => {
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
  const { claude, prompts } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, [true], 1, {
    browser: () =>
      Promise.resolve({
        url: "http://127.0.0.1:1/mcp",
        close: () => undefined,
      }),
  });
  work.switch("build", true);
  await settled(work);
  const turns = prompts.filter((p) => /## Your answer/.test(p));
  assert.ok(turns.length > 0);
  for (const prompt of turns)
    assert.match(prompt, /One browser call may take 120 seconds at most/);
});
