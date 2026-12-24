import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { checkOutcome } from "../src/extensions/factory/builder/check-ends.ts";
import { readCheck } from "../src/extensions/factory/builder/check-file.ts";

// A copy whose products did not start sends the card to Review marked not
// proven, with what they wrote on the card as it was written (#620).

process.env.GIT_AUTHOR_NAME = "t";
process.env.GIT_AUTHOR_EMAIL = "t@t";
process.env.GIT_COMMITTER_NAME = "t";
process.env.GIT_COMMITTER_EMAIL = "t@t";

test("the card gets the whole start failure as a comment, and the check's line stays short", async () => {
  const copy = mkdtempSync(join(tmpdir(), "not-started-"));
  await run("git", ["init", "--quiet", copy]);
  const output = Array.from(
    { length: 12 },
    (_, i) => `line ${String(i + 1)} ${"x".repeat(80)}`,
  ).join("\n");
  const stopped = `The products did not start.\n\n\`\`\`\n${output}\nthe last line\n\`\`\``;
  const said: [string, string][] = [];
  const outcome = await checkOutcome(
    {
      card: { number: 9 } as never,
      onActivity: () => undefined,
      at: { build: () => Promise.resolve({ path: copy }) },
      codeHost: {
        baseBranch: () => Promise.resolve("main"),
        originProblem: () => Promise.resolve(null),
      },
      say: (text, note) => {
        said.push([text, note]);
        return Promise.resolve();
      },
    },
    { status: "setup", text: stopped },
    stopped,
  );
  assert.deepEqual(outcome, { kind: "pass" });
  assert.deepEqual(said, [[stopped, "not-started"]]);
  const limited = readCheck(copy, 9)?.limited ?? "";
  assert.match(limited, /did not start/);
  assert.match(limited, /comment on this card/);
  assert.ok(!limited.includes("line 1"), limited);
});
