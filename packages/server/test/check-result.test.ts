import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { format } from "prettier";

import {
  forgetCheck,
  readCheck,
} from "../src/extensions/factory/builder/check-file.ts";
import {
  checkProblems,
  checkResultOf,
  type CheckInput,
} from "../src/extensions/factory/builder/check-result.ts";
import { startFinish } from "../src/extensions/factory/builder/finish-tool.ts";
import { checkOf, copyWith, notProven, proven } from "./check-stage.ts";
import { callFinish } from "./pretend-finish.ts";

// What the feature check reports with its finish: refused until it is whole,
// kept beside the card's run, and read back from there only.

const FILE = "factory/runs/issue-7-feature-check.md";

test("a check's result says what it lacks: evidence, a reason, a picture that is there", () => {
  const copy = copyWith(null);
  const lacks = (input: CheckInput) => checkProblems(input, copy).join("\n");
  assert.match(lacks({}), /`promises`/);
  // A limited check still lists its promises; a waived one need not.
  assert.match(lacks({ limited: "Needs sign-in." }), /`promises`/);
  assert.equal(lacks({ waived: "No proof needed." }), "");
  assert.match(
    lacks({ promises: [{ promise: "A.", verdict: "proven" }] }),
    /`promises` 1: `saw`/,
  );
  assert.match(
    lacks({ promises: [proven("A."), notProven("B.", "")] }),
    /`promises` 2: `why`/,
  );
  const shot = "factory/runs/issue-7-a.png";
  const pictured = (path: string) => ({
    promises: [proven("A.", { screenshots: [path] })],
  });
  assert.match(lacks(pictured(shot)), /issue-7-a\.png` is not in your copy/);
  assert.match(lacks(pictured("../outside.png")), /not in your copy/);
  writeFileSync(join(copy, shot), "png");
  assert.equal(lacks(pictured(shot)), "");
  // The full path the prompt gives is kept as the path in the copy.
  assert.deepEqual(
    checkResultOf(pictured(join(copy, shot)), copy).promises[0]?.screenshots,
    [shot],
  );
});

test("a next step and a page to open are whole or refused", () => {
  const copy = copyWith(null);
  const lacks = (input: CheckInput) =>
    checkProblems({ promises: [proven("A.")], ...input }, copy).join("\n");
  assert.equal(lacks({ next_step: { answer: "ready" } }), "");
  assert.match(lacks({ next_step: { answer: "safe" } }), /`say`/);
  assert.match(
    lacks({ next_step: { answer: "check-again", say: "Once more." } }),
    /`try_for_real`/,
  );
  assert.match(
    lacks({ next_step: { answer: "broken", say: "It fails." } }),
    /as `not-proven`/,
  );
  assert.equal(lacks({ try_it: { open: "/explore/X-2" } }), "");
  for (const open of ["https://example.test/x", "//evil.test"])
    assert.match(lacks({ try_it: { open } }), /`open`/);
});

test("a check with a made-up verdict or no evidence is refused, and corrects itself in the same session", async () => {
  const copy = copyWith(null);
  const finish = await startFinish({ ending: "check", copy });
  const call = (args: Record<string, unknown>) =>
    callFinish(
      { alsoMcp: [finish.mcp] },
      { result: "done", description: "Built.", ...args },
    );
  try {
    const promise = { promise: "It greets.", saw: "Hello." };
    const wrong = await call({ promises: [{ ...promise, verdict: "pass" }] });
    assert.match(wrong ?? "", /proven/);
    assert.match(
      (await call({
        promises: [{ promise: "It greets.", verdict: "proven" }],
      })) ?? "",
      /`saw`/,
    );
    assert.equal(finish.taken(), null);
    assert.equal(
      await call({ promises: [{ ...promise, verdict: "proven" }] }),
      null,
    );
    const taken = finish.taken();
    assert.ok(taken?.result === "done");
    assert.equal(taken.check?.promises[0]?.verdict, "proven");
  } finally {
    await finish.close();
  }
});

test("the result is kept whole, read back from its block and never from its words", async () => {
  const result = checkOf(
    [
      proven("It *greets* --> all.", {
        did: "Opened\nit.",
        mocked: "A clock.",
      }),
      notProven("It says bye.", "No screen.", {
        look_at: "The page",
        try_it: "Open it.",
        should_see: "Bye.",
      }),
    ],
    {
      limited: "Needs sign-in.",
      not_checked: ["Safari."],
      next_step: { answer: "try-first", say: "Try it." },
      try_it: { open: "/x", set_up: "An idea." },
    },
  );
  const copy = copyWith(result);
  assert.deepEqual(readCheck(copy, 7), result);
  assert.equal(readCheck(copy, 8), null);
  const text = readFileSync(join(copy, FILE), "utf8");
  assert.match(text, /## Proof\n\nNot proven: promise 2\./);
  assert.match(
    text,
    /2\. It says bye\.\n {3}- \*\*Verdict:\*\* Not proven: No/,
  );
  // A project's format check leaves the page as it is.
  assert.equal(await format(text, { parser: "markdown" }), text);
  // Headings and verdicts someone edits decide nothing.
  writeFileSync(
    join(copy, FILE),
    text.replace("## Proof", "### Evidence").replace("Not proven: No", "pass"),
  );
  assert.deepEqual(readCheck(copy, 7), result);
  writeFileSync(
    join(copy, FILE),
    "## Proof\n\n1. A.\n   - **Verdict:** Proven\n",
  );
  assert.equal(readCheck(copy, 7), null);
  forgetCheck(copy, 7);
  forgetCheck(copy, 7);
  assert.equal(readCheck(copy, 7), null);
});
