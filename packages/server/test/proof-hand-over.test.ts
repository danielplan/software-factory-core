import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import {
  notProvenIn,
  notSeenIn,
  proofIn,
} from "../src/extensions/factory/builder/not-seen.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  linkedCommit,
  origin,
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

test("what the builder doubts but the check proved is no mark: the card is ready for review, with the proof list", async () => {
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
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  const note = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(note), "review-ready");
  assert.doesNotMatch(note, /not everything was proven/);
  assert.deepEqual(notProvenIn(card.comments), []);
  assert.equal(proofIn(card.comments)?.promises.length, 1);
  assert.notEqual(host.prs.made[0]?.state, "MERGED");
});

test("a proof picture on the board card is linked in the commit that was pushed, so it opens after the branch is gone", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(join(runs, "issue-2-hello.png"), "a proof picture");
    writeFileSync(
      join(runs, "issue-2-a-greeting.md"),
      "# A greeting\n\n## Result\n\n### Proof\n\n1. **Promise:** The page greets.\n   - **Saw:** the greeting.\n     ![hello](factory/runs/issue-2-hello.png)\n   - **Verdict:** Proven, seen.\n",
    );
    return "Added a greeting.\nSTATUS: done";
  });
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  const shot = proofIn(card.comments)?.promises[0]?.screenshots[0];
  const file = "factory/runs/issue-2-hello.png";
  const commit = linkedCommit(shot?.url ?? "", file);
  assert.ok(commit, `the picture is linked in a commit: ${shot?.url ?? ""}`);
  // The branch is deleted, as when its pull request is merged.
  const held = origin(folder);
  assert.equal(
    await held.show("factory/issue-2", commit, file),
    "a proof picture",
  );
  await held.deleteBranch("factory/issue-2");
  assert.equal(await held.showNow(commit, file), "a proof picture");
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
const FORMAT_TURN = "Fix the Proof's text";

// The card's whole job with a pretend check that writes `first` as its
// Result, and `then` when it is asked to fix the Proof's text.
async function runChecking(first: string, then: string) {
  const sessions: string[] = [];
  const { claude, prompts } = pretendClaude((options) => {
    if (
      /Check the feature/.test(options.prompt) ||
      options.prompt.includes(FORMAT_TURN)
    )
      sessions.push(options.session?.id ?? "");
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    const fixing = options.prompt.includes(FORMAT_TURN);
    writeFileSync(join(runs, "issue-2-a-greeting.md"), fixing ? then : first);
    return "Done.\nSTATUS: done";
  });
  const { copy } = await project();
  const kept = aCard();
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);
  const card = kept.get(2);
  const asked = prompts.filter((p) => p.includes(FORMAT_TURN));
  const last = card?.comments.at(-1)?.body ?? "";
  return { card, host, prompts, sessions, asked, last };
}

test("a Proof the factory cannot read goes back to the checker once, in its conversation, and the card goes on when it is fixed", async () => {
  const run = await runChecking(NO_VERDICTS, FIXED);
  assert.equal(run.asked.length, 1);
  assert.match(run.asked[0] ?? "", /Verdict/);
  assert.match(run.asked[0] ?? "", /do not check the feature again/i);
  // The check is told to read the owner's words since its last stop.
  const check = run.prompts.find((p) => p.includes("Check the feature")) ?? "";
  assert.match(
    check,
    /what the owner wrote on the card since you last stopped/,
  );
  // It is told in the checker's own conversation.
  assert.equal(run.sessions.length, 2);
  assert.equal(run.sessions[1], run.sessions[0]);
  assert.equal(run.card?.stage, "review");
});

test("a Proof that is still unreadable after that stops the card, saying what is wrong", async () => {
  const run = await runChecking(NO_VERDICTS, NO_VERDICTS);
  assert.equal(run.asked.length, 1);
  assert.equal(readNote(run.last), "blocked");
  assert.match(run.last, /could not be read/);
  assert.match(run.last, /Verdict/);
});

test("a Result with no Proof at all is not sent back: the card stops and says what is missing", async () => {
  const run = await runChecking("# A greeting\n\n## Result\n\nFine.\n", FIXED);
  assert.equal(run.asked.length, 0);
  assert.equal(readNote(run.last), "blocked");
  assert.match(run.last, /no Proof/);
});

test("promises the owner said need no proof reach Review as not proven, and nothing merges", async () => {
  const run = await runChecking(
    "# A greeting\n\n## Result\n\n### Proof waived by the owner\n\nThe owner wrote: no need for a proof here. All promises.\n",
    FIXED,
  );
  assert.equal(run.card?.stage, "review");
  assert.match(
    notProvenIn(run.card.comments).join(" "),
    /the owner said no proof is needed/i,
  );
  assert.notEqual(run.host.prs.made[0]?.state, "MERGED");
});

test("a fault the check found and the builder could not fix reaches Review as Something is broken, with the answer on the note", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(
      join(runs, "issue-2-a-greeting.md"),
      `${UNPROVEN}\n### Next step\n\n- **Answer:** Something is broken\n- **Say:** The greeting never changes with the name.\n`,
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
  assert.equal(card?.stage, "review");
  const seen = notSeenIn(card.comments);
  assert.equal(seen.answer?.kind, "broken");
  assert.equal(seen.answer.say, "The greeting never changes with the name.");
  assert.notEqual(host.prs.made[0]?.state, "MERGED");
});

test("a card with every promise proven and a Not checked list reaches Review with the list, and merge on green leaves it", async () => {
  const run = await runChecking(
    `${FIXED}\n## Not checked\n\n- Safari and Firefox.\n`,
    FIXED,
  );
  assert.equal(run.card?.stage, "review");
  assert.equal(readNote(run.last), "review-ready");
  assert.match(run.last, /not everything was checked/);
  assert.match(run.last, /\*\*Not checked\*\*\n\n- Safari and Firefox\./);
  assert.doesNotMatch(run.last, /not everything was proven/);
  const seen = notSeenIn(run.card.comments);
  assert.deepEqual(seen.notChecked, ["Safari and Firefox."]);
  assert.deepEqual(seen.items, []);
  assert.equal(seen.answer?.kind, "ready");
  assert.notEqual(run.host.prs.made[0]?.state, "MERGED");
});
