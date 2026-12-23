import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";

import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import { buildPrompt } from "../src/extensions/factory/builder/prompts.ts";
import { earlierWork } from "../src/extensions/factory/builder/run-file.ts";

const CARD: BoardCard = {
  number: 7,
  title: "A greeting",
  body: "",
  url: "https://github.com/o/r/issues/7",
  stage: "doing",
  closed: false,
  agreedInText: true,
  waitsFor: [],
  pullRequest: null,
  awaitsAnswer: false,
  labels: [],
  stuck: false,
  thread: [],
};

function copyWith(t: TestContext, ...files: string[]): string {
  const copy = mkdtempSync(join(tmpdir(), "run-file-"));
  t.after(() => {
    rmSync(copy, { recursive: true, force: true });
  });
  for (const file of files) {
    mkdirSync(dirname(join(copy, file)), { recursive: true });
    writeFileSync(join(copy, file), "x");
  }
  return copy;
}

const promptIn = (copy: string) =>
  buildPrompt(CARD, earlierWork(copy, CARD.number));

test("a continued card with its run file is told to read it", (t) => {
  for (const file of [
    "factory/runs/issue-7-greeting.md",
    "runs/issue-7-greeting.md",
    "runs/issue-7.md",
  ]) {
    const prompt = promptIn(copyWith(t, file));
    assert.match(prompt, /continue from it \(read the run file first\)/, file);
    assert.doesNotMatch(prompt, /open a new run file/, file);
  }
});

test("a continued card with no run file is told to open one and carry on", (t) => {
  // Another card's run, a picture and the factory's own check file are not it.
  const prompt = promptIn(
    copyWith(
      t,
      "factory/runs/issue-70-other.md",
      "factory/runs/issue-7-list.png",
      "factory/runs/issue-7-feature-check.md",
    ),
  );
  assert.match(prompt, /earlier work on this branch exists/);
  assert.doesNotMatch(prompt, /read the run file/);
  assert.match(prompt, /open a new run file `factory\/runs\/issue-7-/);
  assert.match(prompt, /do not stop/);
});

test("a project that keeps its runs at the top gets the new file there", (t) => {
  const prompt = promptIn(copyWith(t, "runs/README.md"));
  assert.match(prompt, /open a new run file `runs\/issue-7-/);
});

test("a new card is told nothing of earlier work", () => {
  assert.doesNotMatch(buildPrompt(CARD, null), /earlier work|run file first/);
});
