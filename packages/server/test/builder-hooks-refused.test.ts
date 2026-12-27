// What the git hooks refuse to commit goes back to the session that wrote it,
// in the same turn: Try it writes after All tests, so without this the refusal
// only came up at the pull request, and cost a round of fixing the checks.

import assert from "node:assert/strict";
import { chmodSync, rmSync, writeFileSync } from "node:fs";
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
import { isBuild, isRedTests, isTry } from "./step-prompts.ts";

const isRefused = (prompt: string) =>
  prompt.includes("## The git hooks refused your work");

// A commit hook that refuses a staged file named `refused.md`, in the
// repository the cards' copies share.
function refusingHook(source: string) {
  const hook = join(source, ".git", "hooks", "pre-commit");
  writeFileSync(
    hook,
    "#!/bin/sh\nif git diff --cached --name-only | grep -q refused.md; then\n" +
      "  echo 'refused.md is too long' >&2\n  exit 1\nfi\n",
  );
  chmodSync(hook, 0o755);
}

for (const step of ["Build", "Try it"]) {
  test(`what the hooks refuse of ${step}'s work is fixed in its own turn`, async () => {
    const { copy, source } = await project({ verify: "npm test" });
    refusingHook(source);
    const kept = new Map<number, Kept>([
      [
        9,
        {
          title: "A page",
          stage: "todo",
          body: withPlan("", "The plan."),
          comments: [],
        },
      ],
    ]);
    const writes = step === "Build" ? isBuild : isTry;
    const told: { session: string; said: string }[] = [];
    let wroteIn = "";
    let written = "";
    let redTests = 0;
    const { claude } = pretendClaude((options) => {
      if (isRedTests(options.prompt)) redTests++;
      if (isRefused(options.prompt)) {
        told.push({
          session: options.session?.id ?? "",
          said: options.prompt,
        });
        rmSync(written);
      } else if (isBuild(options.prompt)) {
        writeFileSync(join(options.cwd, "app", "PAGE.md"), "built");
      }
      if (writes(options.prompt) && !isRefused(options.prompt)) {
        wroteIn = options.session?.id ?? "";
        written = join(options.cwd, "app", "refused.md");
        writeFileSync(written, "long");
      }
      return "Done.\nSTATUS: done";
    });
    const { work, prs } = setUp(kept, claude, copy, []);
    work.switch("build", true);
    await settled(work);
    work.switch("build", false);
    assert.deepEqual(
      told.map((one) => one.session),
      [wroteIn],
    );
    assert.match(told.map((one) => one.said).join(), /refused\.md is too long/);
    assert.equal(redTests, 0);
    assert.equal(prs.made.length, 1);
    assert.equal(kept.get(9)?.stage, "review");
  });
}
