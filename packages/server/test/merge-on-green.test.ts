import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type KobbleSignal, run } from "@software-factory/core";

import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import type { NewSignal } from "../src/plugs/signals.ts";
import {
  type Kept,
  pretendClaude,
  pretendPullRequests,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// Merge on green: the builder merges its own pull request once every check
// passes, checks main after it, and takes the change back out when main
// fails. The merges are real, into the test's own origin.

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

const writesHello = () =>
  pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  });

// Merges a branch into origin's main, as the code host would: the commit
// that merged it.
async function realMerge(folder: string, branch: string): Promise<string> {
  const clone = mkdtempSync(join(tmpdir(), "merge-"));
  const git = (...args: string[]) => run("git", ["-C", clone, ...args]);
  await run("git", [
    "clone",
    "--quiet",
    "--branch",
    "main",
    join(folder, "origin.git"),
    clone,
  ]);
  await git(
    "merge",
    "--quiet",
    "--no-ff",
    "-m",
    `Merge ${branch}`,
    `origin/${branch}`,
  );
  await git("push", "--quiet", "origin", "main");
  return (await git("rev-parse", "HEAD")).trim();
}

async function onMain(folder: string, file: string): Promise<boolean> {
  const clone = mkdtempSync(join(tmpdir(), "main-"));
  await run("git", [
    "clone",
    "--quiet",
    "--branch",
    "main",
    join(folder, "origin.git"),
    clone,
  ]);
  return existsSync(join(clone, file));
}

// A code host that merges for real, and refuses from the `refuseFrom`th
// merge on.
function merging(folder: string, refuseFrom = Infinity) {
  const prs = pretendPullRequests();
  let merges = 0;
  const merge = async (number: number) => {
    merges += 1;
    if (merges >= refuseFrom) throw new Error("merging is not allowed");
    const pr = prs.made.find((one) => one.number === number);
    if (!pr) throw new Error("no such pull request");
    const commit = await realMerge(folder, pr.branch);
    pr.state = "MERGED";
    return commit;
  };
  return { prs, codeHost: { ...prs.pullRequests, merge } };
}

function signalsKept() {
  const reported: NewSignal[] = [];
  return {
    reported,
    signals: () => ({
      report: (signals: NewSignal[]) => {
        reported.push(...signals);
        return [] as KobbleSignal[];
      },
    }),
  };
}

test("merge on green: every check passes, the builder merges it, main passes after it, the card is done", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder);
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "done");
  assert.deepEqual(
    card.comments.map((c) => readNote(c.body)),
    ["started", "merged"],
  );
  assert.match(card.comments[1]?.body ?? "", /merge on green/);
  assert.equal(host.prs.made[0]?.state, "MERGED");
  assert.ok(await onMain(folder, "app/HELLO.md"));
});

test("merge on green: main fails after the merge, so the change is taken back out and a new stuck card builds it again", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder);
  const kept2 = signalsKept();
  // The card's checks pass; main's, after the merge, fail.
  const { work } = setUp(kept, claude, copy, [true, false], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    signals: kept2.signals,
    now: () => new Date("2026-02-01T10:00:00Z"),
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "done");
  assert.deepEqual(
    card.comments.map((c) => readNote(c.body)),
    ["started", "failed"],
  );
  assert.match(card.comments[1]?.body ?? "", /1 test failed/);
  assert.match(card.comments[1]?.body ?? "", /#3 waits in \*\*Backlog\*\*/);
  // The app API's stream tells it as "reverted".
  assert.equal(
    work.view().cards.find((one) => one.number === 2)?.reverted,
    true,
  );

  // Taken back out through a pull request of its own, merged at once.
  const [first, revert] = host.prs.made;
  assert.equal(revert?.branch, "factory/revert-2");
  assert.equal(revert.state, "MERGED");
  assert.ok(!(await onMain(folder, "app/HELLO.md")));
  assert.match(first?.thread[0]?.body ?? "", /Taken back out in/);

  // A new card, stuck in Backlog, builds it again.
  const again = kept.get(3);
  assert.equal(again?.title, "Again: A greeting");
  assert.equal(again.stage, "backlog");
  assert.ok(again.labels?.includes(STUCK_LABEL));
  assert.match(again.body, /factory\/issue-2/);

  assert.equal(kept2.reported.length, 1);
  const [signal] = kept2.reported;
  assert.equal(signal?.source, "errors");
  assert.equal(signal.at, "2026-02-01T10:00:00.000Z");
});

test("merge on green: when the change cannot be taken back out, the card says main needs a person", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder, 2);
  const kept2 = signalsKept();
  const { work } = setUp(kept, claude, copy, [true, false], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    signals: kept2.signals,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(readNote(card?.comments.at(-1)?.body ?? ""), "failed");
  assert.match(card?.comments.at(-1)?.body ?? "", /Main needs a person now/);
  assert.equal(kept.has(3), false);
  assert.match(kept2.reported[0]?.text ?? "", /could not be taken back out/);
});

test("merge on green: a code host that cannot merge leaves the pull request for review", async () => {
  const { copy } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const { work } = setUp(kept, claude, copy, [true], 1, {
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  assert.equal(readNote(card.comments.at(-1)?.body ?? ""), "review-ready");
  assert.match(card.comments.at(-1)?.body ?? "", /cannot merge it by itself/);
});

test("merge on green: a merge the code host refuses leaves the pull request for review", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder, 1);
  const { work } = setUp(kept, claude, copy, [true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  assert.match(
    card.comments.at(-1)?.body ?? "",
    /did not merge it \(merging is not allowed\)/,
  );
});

// A code host whose first merge finds main moved on: another card merged
// first (a commit pushed to main), so it refuses; later merges go through.
function mainMovesOnce(folder: string) {
  const prs = pretendPullRequests();
  let merges = 0;
  const merge = async (number: number) => {
    merges += 1;
    if (merges === 1) {
      const clone = mkdtempSync(join(tmpdir(), "other-"));
      const git = (...args: string[]) => run("git", ["-C", clone, ...args]);
      await run("git", [
        "clone",
        "--quiet",
        "--branch",
        "main",
        join(folder, "origin.git"),
        clone,
      ]);
      writeFileSync(join(clone, "OTHER.md"), "Another card");
      await git("add", "OTHER.md");
      await git(
        "-c",
        "user.name=t",
        "-c",
        "user.email=t@t",
        "commit",
        "--quiet",
        "-m",
        "Another card",
      );
      await git("push", "--quiet", "origin", "main");
      throw new Error("the branch is behind main");
    }
    const pr = prs.made.find((one) => one.number === number);
    if (!pr) throw new Error("no such pull request");
    const commit = await realMerge(folder, pr.branch);
    pr.state = "MERGED";
    return commit;
  };
  return { prs, codeHost: { ...prs.pullRequests, merge } };
}

test("merge on green: when main moved on while the card was built, it is built again on the newest main and merged", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = mainMovesOnce(folder);
  const { work } = setUp(kept, claude, copy, [true, true, true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  const notes = (card?.comments ?? []).map((comment) => readNote(comment.body));
  assert.ok(notes.includes("merge-again"));
  assert.equal(notes.at(-1), "merged");
  assert.equal(card?.stage, "done");
  assert.ok(await onMain(folder, "app/HELLO.md"));
  assert.ok(await onMain(folder, "OTHER.md"));
});

test("merge on green: a feature check that could only look at part of it leaves the card in Review for the owner", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    const runs = join(options.cwd, "factory", "runs");
    mkdirSync(runs, { recursive: true });
    writeFileSync(
      join(runs, "issue-2-a-greeting.md"),
      "# A greeting\n\n## Result\n\n### Proof\n\n1. **Promise:** The greeting shows after sign-in.\n   - **Verdict:** Not proven, needs sign-in.\n\n### Feature check limited\n\nNeeds sign-in: the copy has no signed-in account.\n\nNot tried: the greeting after sign-in.\n\n### Later\n\nNothing.\n",
    );
    return "Added a greeting.\nSTATUS: done";
  });
  const host = merging(folder);
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
  });
  work.switch("build", true);
  await settled(work);

  const card = kept.get(2);
  assert.equal(card?.stage, "review");
  assert.deepEqual(
    card.comments.map((c) => readNote(c.body)),
    ["started", "review-ready"],
  );
  assert.match(card.comments[1]?.body ?? "", /could only look at part/);
  assert.match(card.comments[1]?.body ?? "", /greeting after sign-in/);
  assert.doesNotMatch(card.comments[1]?.body ?? "", /Nothing\./);
  assert.notEqual(host.prs.made[0]?.state, "MERGED");
  assert.ok(!(await onMain(folder, "app/HELLO.md")));
});
