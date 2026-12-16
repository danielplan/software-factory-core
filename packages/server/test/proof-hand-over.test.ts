import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import {
  notProvenIn,
  proofIn,
} from "../src/extensions/factory/builder/not-proven.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  pretendClaude,
  pretendPullRequests,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// The hand-over with a feature check's proof list: a promise not proven
// stops the card at the check, what the builder did not test keeps it in
// Review, and merge on green never merges either one.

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

// A code host that fails the test when anything is merged.
function neverMerging() {
  const prs = pretendPullRequests();
  const codeHost = {
    ...prs.pullRequests,
    merge: () => Promise.reject(new Error("it must not be merged")),
  };
  return { prs, codeHost };
}

const UNPROVEN =
  "# A greeting\n\n## Result\n\n### Proof\n\n1. **Promise:** The page greets.\n   - **Verdict:** Proven, seen.\n\n2. **Promise:** The greeting changes with the name.\n   - **Verdict:** Not proven, the page never reads the name.\n";

test("a feature check that says done while its proof list leaves a promise not proven stops the card", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(join(runs, "issue-2-a-greeting.md"), UNPROVEN);
    return "Done.\nSTATUS: done";
  });
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.notEqual(card?.stage, "review");
  const last = card?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "blocked");
  assert.match(last, /not proven/);
  assert.match(last, /The greeting changes with the name/);
});

test("merge on green: what the builder says is not proven leaves the card in Review with the proof list", async () => {
  const { copy } = await project();
  const kept = aCard();
  // The proof list is written after the check (the pretend check writes none).
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(
      join(runs, "issue-2-a-greeting.md"),
      "# A greeting\n\n## Result\n\n### Proof\n\n1. **Promise:** The page greets.\n   - **Verdict:** Proven, seen.\n",
    );
    return "Added a greeting.\n\n### Not proven\n\n- The greeting on a phone, not opened.\nSTATUS: done";
  });
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  const note = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(note), "review-ready");
  assert.match(note, /not everything was proven/);
  assert.deepEqual(notProvenIn(card.comments), [
    "The greeting on a phone, not opened.",
  ]);
  assert.equal(proofIn(card.comments)?.promises.length, 1);
  assert.notEqual(host.prs.made[0]?.state, "MERGED");
});

test("a feature check that says done on a report like #571's, no Proof and the promise under Not checked, stops the card", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(
      join(runs, "issue-2-a-greeting.md"),
      "# A greeting\n\n## Result\n\n### Journeys\n\n1. Reloaded the page.\n\n### Not checked\n\n- The greeting changes on screen: the page never reads the name.\n",
    );
    return "Done.\nSTATUS: done";
  });
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.notEqual(card?.stage, "review");
  const last = card?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "blocked");
  assert.match(last, /no Proof/);
  assert.equal(host.prs.made.length, 0);
});

const NO_VERDICTS =
  "# A greeting\n\n## Result\n\n### Proof\n\nAll promises hold: I opened the page and saw each.\n";
const FIXED =
  "# A greeting\n\n## Result\n\n### Proof\n\n1. The page greets.\n   - **Verdict:** Proven, seen.\n";

const sessions: string[] = [];

// A pretend check that writes `first` as its Result, and `then` when it is
// asked to fix the Proof's text.
function checkWriting(first: string, then: string) {
  return pretendClaude((options) => {
    if (/Check the feature|Fix the Proof's text/.test(options.prompt))
      sessions.push(options.session?.id ?? "");
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    const fixing = options.prompt.includes("Fix the Proof's text");
    writeFileSync(join(runs, "issue-2-a-greeting.md"), fixing ? then : first);
    return "Done.\nSTATUS: done";
  });
}

test("a Proof the factory cannot read goes back to the checker once, in its conversation, and the card goes on when it is fixed", async () => {
  sessions.length = 0;
  const { copy } = await project();
  const kept = aCard();
  const { claude, prompts } = checkWriting(NO_VERDICTS, FIXED);
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: neverMerging().codeHost,
  });
  work.switch("build", true);
  await settled(work);

  const asked = prompts.filter((p) => p.includes("Fix the Proof's text"));
  assert.equal(asked.length, 1);
  assert.match(asked[0] ?? "", /Verdict/);
  assert.match(asked[0] ?? "", /do not check the feature again/i);
  // The check is told to read the owner's words since its last stop.
  const check = prompts.find((p) => p.includes("Check the feature")) ?? "";
  assert.match(
    check,
    /what the owner wrote on the card since you last stopped/,
  );
  // It is told in the checker's own conversation.
  assert.equal(sessions.length, 2);
  assert.equal(sessions[1], sessions[0]);
  assert.equal(kept.get(2)?.stage, "review");
});

test("a Proof that is still unreadable after that stops the card, saying what is wrong", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude, prompts } = checkWriting(NO_VERDICTS, NO_VERDICTS);
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: neverMerging().codeHost,
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(
    prompts.filter((p) => p.includes("Fix the Proof's text")).length,
    1,
  );
  const last = kept.get(2)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "blocked");
  assert.match(last, /could not be read/);
  assert.match(last, /Verdict/);
});

test("a Result with no Proof at all is not sent back: the card stops and says what is missing", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude, prompts } = checkWriting(
    "# A greeting\n\n## Result\n\nFine.\n",
    FIXED,
  );
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: neverMerging().codeHost,
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(
    prompts.filter((p) => p.includes("Fix the Proof's text")).length,
    0,
  );
  const last = kept.get(2)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "blocked");
  assert.match(last, /no Proof/);
});

test("promises the owner said need no proof reach Review as not proven, and nothing merges", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude } = checkWriting(
    "# A greeting\n\n## Result\n\n### Proof waived by the owner\n\nThe owner wrote: no need for a proof here. All promises.\n",
    FIXED,
  );
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  assert.match(
    notProvenIn(card.comments)[0] ?? "",
    /the owner said no proof is needed/i,
  );
  assert.notEqual(host.prs.made[0]?.state, "MERGED");
});
