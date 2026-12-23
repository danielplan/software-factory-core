import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import {
  notProvenIn,
  notSeenIn,
  proofIn,
} from "../src/extensions/factory/builder/not-seen.ts";
import { proofOf } from "../src/extensions/factory/builder/not-proven.ts";
import {
  answerMark,
  markComment,
  notProvenMark,
  proofMark,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import type { CheckResult } from "../src/extensions/factory/builder/check-result.ts";
import { reviewMarks } from "../src/extensions/factory/builder/review-cards.ts";
import { RESOLVE_ASK } from "../src/extensions/factory/builder/pull-requests.ts";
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
import { checkOf, notProven, proven } from "./check-stage.ts";
import { found } from "./pretend-finish.ts";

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

const CHECK = "Your step: Check the feature";
const UNPROVEN = [
  proven("The page greets."),
  notProven("The greeting changes with the name.", "the page never reads it."),
];

// What the board says about the card in Review.
function reviewSays(card: Kept) {
  const marks = reviewMarks([
    { number: 2, stage: card.stage, thread: card.comments },
  ]);
  return marks.get(2) ?? { notSeen: null, learned: [] };
}

// The card's whole job, merging on green, with a check that reports `result`.
async function runChecking(
  result: CheckResult,
  {
    built = "Added a greeting.\nSTATUS: done",
    kept = aCard(),
    run: record = "",
  } = {},
) {
  const { claude, prompts } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(join(runs, "issue-2-hello.png"), "a proof picture");
    if (record) writeFileSync(join(runs, "issue-2-hello.md"), record);
    return options.prompt.includes(CHECK) ? found(result) : built;
  });
  const { copy, folder } = await project();
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => !record,
  });
  work.switch("build", true);
  await settled(work);
  const card = kept.get(2);
  assert.ok(card);
  return {
    card,
    host,
    prompts,
    folder,
    last: card.comments.at(-1)?.body ?? "",
  };
}

test("a feature check that leaves a promise not proven stops the card, whatever else it says", async () => {
  const job = await runChecking(
    checkOf(UNPROVEN, { next_step: { answer: "safe", say: "It is fine." } }),
  );
  assert.equal(job.card.stage, "backlog");
  assert.equal(readNote(job.last), "failed");
  assert.match(job.last, /not proven/);
  assert.match(job.last, /The greeting changes with the name/);
  assert.equal(job.host.prs.made.length, 0);
  // Its own words and headings are never looked at: it was asked once.
  assert.equal(job.prompts.filter((p) => p.includes(CHECK)).length, 1);
});

test("a proof picture on the board card is linked in the commit that was pushed, so it opens after the branch is gone", async () => {
  const file = "factory/runs/issue-2-hello.png";
  const job = await runChecking(
    checkOf([proven("The page greets.", { screenshots: [file] })], {
      not_checked: ["Safari and Firefox."],
    }),
  );
  assert.equal(job.card.stage, "review");
  const shot = proofIn(job.card.comments)?.promises[0]?.screenshots[0];
  const commit = linkedCommit(shot?.url ?? "", file);
  assert.ok(commit, `the picture is linked in a commit: ${shot?.url ?? ""}`);
  // The branch is deleted, as when its pull request is merged.
  const held = origin(job.folder);
  assert.equal(
    await held.show("factory/issue-2", commit, file),
    "a proof picture",
  );
  // The result is on the branch too, for people and for a later job.
  assert.match(
    await held.showNow(commit, "factory/runs/issue-2-feature-check.md"),
    /all 1 promises proven/,
  );
  await held.deleteBranch("factory/issue-2");
  assert.equal(await held.showNow(commit, file), "a proof picture");
});

test("what was not checked is listed in Review, and merge on green leaves the card", async () => {
  const job = await runChecking(
    checkOf([proven("The page greets.")], {
      not_checked: ["Safari and Firefox."],
    }),
    // What the builder doubts but the check proved is no mark.
    {
      built:
        "Added a greeting.\n\n### Not proven\n\n- On a phone, not opened.\nSTATUS: done",
    },
  );
  assert.equal(job.card.stage, "review");
  assert.equal(readNote(job.last), "review-ready");
  assert.match(job.last, /not everything was checked/);
  assert.match(job.last, /\*\*Not checked\*\*\n\n- Safari and Firefox\./);
  assert.doesNotMatch(job.last, /not everything was proven/);
  const seen = notSeenIn(job.card.comments);
  assert.deepEqual(seen.notChecked, ["Safari and Firefox."]);
  assert.deepEqual(seen.items, []);
  assert.equal(seen.answer?.kind, "ready");
  assert.notEqual(job.host.prs.made[0]?.state, "MERGED");
});

test("promises the owner said need no proof reach Review as not proven, and nothing merges", async () => {
  const job = await runChecking(
    checkOf([], { waived: "They wrote: no need for a proof here. All." }),
  );
  assert.equal(job.card.stage, "review");
  assert.match(
    notProvenIn(job.card.comments).join(" "),
    /the owner said no proof is needed/i,
  );
  assert.notEqual(job.host.prs.made[0]?.state, "MERGED");
});

test("a limited check goes to Review with what it could not try, and nothing merges", async () => {
  const job = await runChecking(
    checkOf(UNPROVEN, { limited: "Needs sign-in: the greeting by name." }),
  );
  assert.equal(job.card.stage, "review");
  assert.match(job.last, /could only look at part of it/);
  assert.match(job.last, /Needs sign-in: the greeting by name\./);
  assert.equal(notSeenIn(job.card.comments).items.length, 1);
  assert.notEqual(job.host.prs.made[0]?.state, "MERGED");
});

test("a fault the check found and the builder could not fix reaches Review as Something is broken, with the answer on the note", async () => {
  const say = "The greeting never changes with the name.";
  const job = await runChecking(
    checkOf(UNPROVEN, { next_step: { answer: "broken", say } }),
  );
  assert.equal(job.card.stage, "review");
  const seen = notSeenIn(job.card.comments);
  assert.equal(seen.answer?.kind, "broken");
  assert.equal(seen.answer.say, say);
  assert.notEqual(job.host.prs.made[0]?.state, "MERGED");
});

test("a design rule the run learned is said on the card in Review, from the run file", async () => {
  const job = await runChecking(checkOf([proven("The page greets.")]), {
    run: "# A greeting\n\nLearned: a card carries one label, its type\n",
  });
  assert.match(
    job.last,
    /\*\*Learned\*\*\n\n- a card carries one label, its type/,
  );
  assert.deepEqual(reviewSays(job.card).learned, [
    "a card carries one label, its type",
  ]);
});

// A card in Review from before results were kept: only its note has the proof.
test("an older card that only takes in the newest main keeps the proof its note carries", async () => {
  const proof = proofOf(checkOf(UNPROVEN));
  assert.ok(proof);
  const lines = [
    "The greeting changes with the name: the page never reads it.",
  ];
  const answer = {
    kind: "safe",
    say: "Look later.",
    tryReal: "",
    tried: false,
  };
  const marks = [
    notProvenMark(lines),
    proofMark(proof),
    answerMark(answer as Parameters<typeof answerMark>[0]),
  ].join("\n");
  const said = (body: string, author: string) => ({
    author,
    body,
    at: "2026-01-01T00:00:00Z",
    where: "card" as const,
  });
  const kept = aCard();
  kept
    .get(2)
    ?.comments.push(
      said(markComment(`Built.\n\n${marks}`, "review-ready"), "factory"),
      said(RESOLVE_ASK, "owner"),
    );
  const { folder, source, copy } = await project();
  await branchBuilt(source);
  const { claude, prompts } = pretendClaude(() => "Done.\nSTATUS: done");
  const host = neverMerging();
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
  });
  work.switch("build", true);
  await settled(work);
  assert.ok(existsSync(folder));
  assert.equal(prompts.length, 0);
  const comments = kept.get(2)?.comments ?? [];
  assert.equal(
    comments.filter((m) => readNote(m.body) === "review-ready").length,
    2,
  );
  assert.deepEqual(proofIn(comments), proof);
  assert.equal(notSeenIn(comments).answer?.say, "Look later.");
});

// The card's branch as an earlier build pushed it.
async function branchBuilt(source: string) {
  const git = (...args: string[]) => run("git", ["-C", source, ...args]);
  await git("checkout", "--quiet", "-b", "factory/issue-2");
  writeFileSync(join(source, "app", "HELLO.md"), "Hello");
  await git("add", ".");
  await git("commit", "--quiet", "-m", "built");
  await git("push", "--quiet", "origin", "factory/issue-2");
  await git("checkout", "--quiet", "main");
  await git("branch", "--quiet", "-D", "factory/issue-2");
}
