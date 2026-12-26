import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import type { Cards } from "../src/cards/cards.ts";
import type { PullRequest, PullRequests } from "../src/code-host.ts";
import { onlyCatchesUp } from "../src/extensions/factory/builder/decide.ts";
import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import {
  markComment,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import { pageMark } from "../src/extensions/factory/builder/review-note.ts";
import { readPage } from "../src/extensions/factory/builder/page.ts";
import {
  askedToMerge,
  MERGE_ASK,
  RESOLVE_ASK,
} from "../src/extensions/factory/builder/pull-requests.ts";
import {
  type BuildCopy,
  builderTurn,
} from "../src/extensions/factory/builder/turn.ts";
import {
  mergeOne,
  mergeRoutes,
  resolveOne,
} from "../src/extensions/factory/merge-routes.ts";
import { Refused } from "../src/refused.ts";
import {
  type Kept,
  pretendClaude,
  pretendPullRequests,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { pretendQueue } from "./merge-stage.ts";
import { finishing, withFinish } from "./pretend-finish.ts";

// Merge from the board: at once when it can; a clash (or a merge GitHub
// refuses) sends the card back with the merge ask, and the builder settles
// it and merges by itself. A clash left after the turn gets one more go
// before the owner is asked, and a run that failed is no question.

// The pushed branch holds the newest main: the usual case.
const holdsMain = () => Promise.resolve(true);

function board() {
  const said: { number: number; text: string }[] = [];
  const moved: { number: number; stage: string }[] = [];
  const cards = {
    show: () => Promise.resolve({ comments: [] }),
    comment: (number: number, text: string) => {
      said.push({ number, text });
      return Promise.resolve();
    },
    move: (number: number, stage: string) => {
      moved.push({ number, stage });
      return Promise.resolve();
    },
  } as unknown as Cards;
  return { cards, said, moved };
}

function host(pr: Partial<PullRequest> | null, refuse = false) {
  const merged: number[] = [];
  const pullRequests = {
    find: () =>
      Promise.resolve(
        pr ? { number: 9, url: "u", state: "OPEN", draft: false, ...pr } : null,
      ),
    merge: (number: number) => {
      if (refuse) return Promise.reject(new Refused("not mergeable"));
      merged.push(number);
      return Promise.resolve("abc");
    },
  } as unknown as PullRequests;
  return { pullRequests, merged };
}

const merging = (
  cards: Cards,
  host: PullRequests,
  ready: (number: number) => Promise<boolean> = holdsMain,
) => ({ cards, host, ready, ...pretendQueue() });

test("Merge: main moved on since its checks, so a merge job starts and the card stays in Review", async () => {
  const { cards, said, moved } = board();
  const { pullRequests, merged } = host({});
  const behind = () => Promise.resolve(false);
  const merges = merging(cards, pullRequests, behind);
  assert.deepEqual(await mergeOne(merges, 4), { merging: true, after: null });
  assert.deepEqual(merged, []);
  assert.deepEqual(merges.added, [{ number: 4, merge: true }]);
  assert.deepEqual(said, []);
  assert.deepEqual(moved, []);
});

test("Merge: merged at once when it can", async () => {
  const { cards, said } = board();
  const { pullRequests, merged } = host({});
  assert.deepEqual(await mergeOne(merging(cards, pullRequests), 4), {
    merged: 9,
  });
  assert.deepEqual(merged, [9]);
  assert.deepEqual(said, []);
});

test("Merge: a clash, or a merge GitHub refuses, starts a merge job", async () => {
  for (const [pr, refuse] of [
    [{ conflicting: true }, false],
    [{}, true],
  ] as const) {
    const { cards, moved } = board();
    const { pullRequests, merged } = host(pr, refuse);
    const merges = merging(cards, pullRequests);
    assert.deepEqual(await mergeOne(merges, 4), {
      merging: true,
      after: null,
    });
    assert.deepEqual(merged, []);
    assert.deepEqual(moved, []);
  }
  const { cards } = board();
  await assert.rejects(
    mergeOne(merging(cards, host(null).pullRequests), 4),
    Refused,
  );
});

test("Merge and Resolve: refused while the card is being built, or with a job of another computer", async () => {
  const { cards } = board();
  const building = {
    ...cards,
    show: () => Promise.resolve({ stage: "doing", comments: [] }),
  } as unknown as Cards;
  await assert.rejects(
    mergeOne(merging(building, host({}).pullRequests), 4),
    /not in Review/,
  );
  const taken = {
    ...merging(cards, host({}).pullRequests, () => Promise.resolve(false)),
    take: () => Promise.reject(new Refused("Card #4 is built on Ann.")),
  };
  await assert.rejects(mergeOne(taken, 4), /built on Ann/);
  assert.deepEqual(taken.added, []);
});

test("Resolve: a job that does not merge", async () => {
  const { cards } = board();
  const { pullRequests, merged } = host({ conflicting: true });
  const merges = merging(cards, pullRequests);
  await resolveOne(merges, 4);
  assert.deepEqual(merges.added, [{ number: 4, merge: false }]);
  assert.deepEqual(merged, []);
});

const owner = (body: string) => ({
  author: "o",
  body,
  at: "",
  where: "card" as const,
});
const ready = {
  author: "f",
  body: "Ready.\n\n<!-- software-factory:review-ready -->",
  at: "",
  where: "card" as const,
};

test("the merge ask: the card only catches up, and is merged once green", () => {
  const card = { thread: [ready, owner(MERGE_ASK)] };
  assert.equal(readNote(ready.body), "review-ready");
  assert.equal(askedToMerge(card), true);
  assert.equal(onlyCatchesUp(card, [RESOLVE_ASK, MERGE_ASK]), true);
  assert.equal(askedToMerge({ thread: [ready, owner("Blue.")] }), false);
});

test("a card sent back with the merge ask is merged when green, though the team waits for review", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      2,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [owner(MERGE_ASK)],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  });
  const prs = pretendPullRequests();
  const merged: number[] = [];
  const { work } = setUp(kept, claude, copy, [true, true], 1, {
    codeHost: {
      ...prs.pullRequests,
      merge: (number: number) => {
        merged.push(number);
        return Promise.resolve("abc");
      },
    },
    mergeOnGreen: () => false,
  });
  work.switch("build", true);
  await settled(work);
  assert.equal(merged.length, 1);
});

const CARD: BoardCard = {
  number: 7,
  title: "Export",
  url: "u",
  body: "",
  stage: "doing",
  closed: false,
  agreedInText: true,
  waitsFor: [],
  thread: [],
  pullRequest: null,
  awaitsAnswer: false,
  labels: [],
  stuck: false,
};

async function clashingCopy(left: string[][]) {
  const path = mkdtempSync(join(tmpdir(), "clash-"));
  await run("git", ["-C", path, "init", "--quiet"]);
  const aborted: boolean[] = [];
  const copy: BuildCopy = {
    path,
    prepareSharedBranch: () => Promise.resolve(),
    workOnMain: () => Promise.resolve(false),
    heldElsewhere: () => Promise.resolve(null),
    bringInMain: () => Promise.resolve(["a.md"]),
    clashing: () => Promise.resolve(left.shift() ?? []),
    abortMerge: () => {
      aborted.push(true);
      return Promise.resolve();
    },
  };
  return { copy, aborted };
}

function turnWith(copy: BuildCopy, answers: (string | null)[]) {
  const { claude, prompts } = pretendClaude(() => answers.shift() ?? null);
  const done = withFinish(copy.path, (tools) =>
    builderTurn({
      claude: finishing(claude),
      tools,
      copy,
      card: CARD,
      prompt: "Build it.",
      onActivity: () => {},
      model: undefined,
      timeLimitMs: 1000,
      host: { originProblem: () => Promise.resolve(null), fileLink: () => "" },
      now: new Date(),
    }),
  );
  return { done, prompts };
}

test("a clash left after the turn gets one more go before the owner is asked", async () => {
  const { copy } = await clashingCopy([["a.md"], []]);
  const { done, prompts } = turnWith(copy, [
    "Done.\nSTATUS: done",
    "Settled.\nSTATUS: done",
  ]);
  assert.equal((await done).status, "done");
  assert.match(prompts[1] ?? "", /still clash with main: `a\.md`/);
});

test("a run that failed never tried the clash: a failure, not a question", async () => {
  const { copy, aborted } = await clashingCopy([["a.md"], ["a.md"]]);
  const { done } = turnWith(copy, [null]);
  const result = await done;
  assert.equal(result.status, "failed");
  assert.deepEqual(aborted, [true]);
});

// A card whose last note has this page, with Try it's word: Merge asks
// first when the word is "needs you" or "broken".
function reviewedBoard(
  page: string,
  word: "works" | "broken" | "needs you",
  say?: string,
) {
  const { cards, said, moved } = board();
  const note = markComment(
    `Built.\n\n${pageMark({ page: readPage(page), word, ...(say ? { say } : {}) })}`,
    "review-ready",
  );
  const shown = {
    show: () =>
      Promise.resolve({
        comments: [{ author: "f", body: note, at: "2026-01-01" }],
      }),
  };
  return { cards: { ...cards, ...shown } as unknown as Cards, said, moved };
}

for (const [word, say, why] of [
  ["broken", undefined, /says #4 is broken\./],
  [
    "needs you",
    "Decide whether old orders are deleted.",
    /needs you: Decide whether old orders are deleted\./,
  ],
  ["needs you", undefined, /needs you: a person has to look\./],
] as const) {
  test(`Merge: "${word}"${say ? " with its sentence" : ""} is asked about first, and merged anyway when the person says so`, async () => {
    const { cards, moved } = reviewedBoard("- [x] It saves.", word, say);
    const { pullRequests, merged } = host({});
    await assert.rejects(mergeOne(merging(cards, pullRequests), 4), why);
    assert.deepEqual(merged, []);
    assert.deepEqual(moved, []);
    assert.deepEqual(await mergeOne(merging(cards, pullRequests), 4, true), {
      merged: 9,
    });
  });
}

for (const [name, page] of [
  ["open lines", "- [x] It saves.\n- [ ] The data changes on screen."],
  ["nothing ticked", "- [ ] The data changes on screen."],
  ["no ticks at all", "Looked at it."],
] as const) {
  test(`Merge: it works with ${name}: merged without asking`, async () => {
    const { cards } = reviewedBoard(page, "works");
    const { pullRequests } = host({});
    assert.deepEqual(await mergeOne(merging(cards, pullRequests), 4), {
      merged: 9,
    });
  });
}

test("Merge on a card already in line for a Resolve still asks when it needs a person", async () => {
  const { cards } = reviewedBoard(
    "- [x] It saves.",
    "needs you",
    "The data changes on screen.",
  );
  const { pullRequests, merged } = host({});
  const { queue, take, added } = pretendQueue();
  queue.add(4, false);
  const routes = mergeRoutes(
    () => ({ cards }),
    () => pullRequests,
    () => ({ queue, take }),
    holdsMain,
  );
  const press = (body: object) =>
    Promise.resolve(
      routes["POST /api/kobble/factory/merge"]?.(
        { number: 4, ...body },
        new URL("http://kobble.test/x"),
      ),
    );
  await assert.rejects(press({}), /The data changes on screen\./);
  assert.deepEqual(added, [{ number: 4, merge: false }]);
  assert.deepEqual(merged, []);
  await press({ anyway: true });
  assert.deepEqual(added.at(-1), { number: 4, merge: true });
});
