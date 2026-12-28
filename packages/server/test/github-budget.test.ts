import assert from "node:assert/strict";
import test from "node:test";

import type { Card, CardDetail, Cards } from "../src/cards/cards.ts";
import type { PullRequests } from "../src/code-host.ts";
import { BoardWork } from "../src/extensions/factory/builder/board-work.ts";
import { settler } from "../src/extensions/factory/builder/connect-work.ts";
import type { Jobs } from "../src/extensions/factory/builder/jobs.ts";
import { KeptDetails } from "../src/extensions/factory/builder/snapshot.ts";
import { withReset } from "../src/extensions/github/limit.ts";
import { githubPullRequests } from "../src/extensions/github/pull-requests.ts";
import {
  forgetSignedIn,
  signedIn,
} from "../src/extensions/github/signed-in.ts";
import { answer, type Cli } from "../src/github-cli.ts";
import { FeedbackBoard } from "../src/feedback/board.ts";
import type { CodeHost } from "../src/code-host.ts";
import { OverLimit, Refused } from "../src/refused.ts";

// Several factories on one computer share one GitHub account's hourly
// limits: a reading of the board asks little, asks again only about what
// changed, and waits when GitHub refuses for now.

function countingCli(answers: (args: string[]) => unknown) {
  const asked: string[][] = [];
  const cli: Cli = {
    run: (args) => {
      asked.push(args);
      const out = answers(args);
      if (out instanceof Error)
        return Promise.resolve({ code: 1, out: "", err: out.message });
      return Promise.resolve({
        code: 0,
        out: typeof out === "string" ? out : JSON.stringify(out),
        err: "",
      });
    },
    start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
  };
  return { cli, asked };
}

test("GitHub's limit reached is told apart from other refusals", () => {
  const ran = (err: string) => ({ code: 1, out: "", err });
  assert.throws(
    () =>
      answer(ran("GraphQL: API rate limit already exceeded for user ID 1.")),
    OverLimit,
  );
  assert.throws(
    () => answer(ran("You have exceeded a secondary rate limit.")),
    OverLimit,
  );
  assert.throws(
    () => answer(ran("Not Found")),
    (error) => error instanceof Refused && !(error instanceof OverLimit),
  );
  assert.equal(answer({ code: 0, out: "ok", err: "" }), "ok");
});

test("waiting for the limit: GitHub's word, else the last reading's, else a quarter of an hour", async () => {
  const now = new Date("2026-01-01T10:00:00Z");
  const reset = Date.parse("2026-01-01T10:40:00Z") / 1000;
  const said = countingCli(() => ({
    resources: {
      core: { remaining: 4000, reset: reset - 600 },
      graphql: { remaining: 0, reset },
    },
  }));
  const told = await withReset(said.cli, new OverLimit("x"), null, now);
  assert.ok(told instanceof OverLimit);
  assert.equal(told.until?.toISOString(), "2026-01-01T10:40:00.000Z");

  // Too few points left for the question: as good as none.
  const few = countingCli(() => ({
    resources: {
      core: { limit: 5000, remaining: 4000, reset: reset - 600 },
      graphql: { limit: 5000, remaining: 12, reset },
    },
  }));
  const soon = await withReset(few.cli, new OverLimit("x"), null, now);
  assert.equal(
    (soon as OverLimit).until?.toISOString(),
    "2026-01-01T10:40:00.000Z",
  );

  const unsaid = countingCli(() => ({
    resources: { graphql: { remaining: 9 } },
  }));
  const last = { resets: new Date("2026-01-01T10:20:00Z") };
  const known = await withReset(unsaid.cli, new OverLimit("x"), last, now);
  assert.equal(
    (known as OverLimit).until?.toISOString(),
    "2026-01-01T10:20:00.000Z",
  );
  const quiet = countingCli(() => new Error("offline"));
  const guessed = await withReset(quiet.cli, new OverLimit("x"), null, now);
  assert.equal(
    (guessed as OverLimit).until?.toISOString(),
    "2026-01-01T10:15:00.000Z",
  );
  const other = new Error("no");
  assert.equal(await withReset(quiet.cli, other, null, now), other);
});

const listed = (number: number, updatedAt: string) => ({
  number,
  url: `https://x/pull/${String(number)}`,
  state: "OPEN",
  isDraft: false,
  mergeable: "MERGEABLE",
  headRefName: `factory/card-${String(number)}`,
  updatedAt,
});

test("the cards' pull requests come from one listing, and what was said is read again only once it changed", async () => {
  let updatedAt = "2026-01-01T00:00:00Z";
  let clock = 0;
  const { cli, asked } = countingCli((args) => {
    const answers: Record<string, unknown> = {
      list: [listed(7, updatedAt), listed(8, updatedAt)],
      view: { comments: [], reviews: [] },
    };
    return answers[args[1] ?? ""] ?? [];
  });

  const prs = githubPullRequests(cli, "o/r", () => clock);
  const count = (what: string) =>
    asked.filter((a) => a.join(" ").startsWith(what)).length;

  assert.equal((await prs.find("factory/card-7"))?.number, 7);
  assert.equal((await prs.find("factory/card-8"))?.number, 8);
  assert.equal(await prs.find("factory/card-9"), null);
  await prs.said(7);
  await prs.said(7);
  assert.equal(count("pr list"), 1);
  assert.equal(count("pr view"), 1);

  // A while later, nothing changed: listed again, nothing more read.
  clock += 60_000;
  await prs.said(7);
  assert.equal(count("pr list"), 2);
  assert.equal(count("pr view"), 1);

  // Changed on GitHub (here by the factory's own comment): read again.
  updatedAt = "2026-01-02T00:00:00Z";
  await prs.comment(7, "Done");
  await prs.said(7);
  assert.equal(count("pr view"), 2);
});

test("a card's pull request older than one listing is looked up on its own", async () => {
  const many = Array.from({ length: 100 }, (_, at) => listed(at + 100, "t"));
  const { cli, asked } = countingCli((args) =>
    args.includes("--head") ? [listed(7, "t")] : many,
  );
  const prs = githubPullRequests(cli, "o/r");
  assert.equal((await prs.find("factory/card-7"))?.number, 7);
  assert.ok(asked.some((a) => a.includes("--head")));
});

const card = (number: number, changedAt?: string): Card => ({
  number,
  title: "T",
  stage: "todo",
  column: "To do",
  url: "",
  labels: [],
  closed: false,
  waitsFor: [],
  ...(changedAt ? { changedAt } : {}),
});

test("a card unchanged since the last reading is not read again", async () => {
  const shown: number[] = [];
  const cards = {
    show: (number: number, listedCard?: Card) => {
      shown.push(number);
      return Promise.resolve({
        ...(listedCard ?? card(number)),
        body: "",
        agreed: false,
        comments: [],
        dependsOn: [],
        neededBy: [],
        kept: null,
      } satisfies CardDetail);
    },
  } as unknown as Cards;
  const kept = new KeptDetails();
  await kept.of(card(1, "a"), cards);
  await kept.of(card(1, "a"), cards);
  await kept.of(card(1, "b"), cards);
  // Without a time of change, always read.
  await kept.of(card(2), cards);
  await kept.of(card(2), cards);
  assert.deepEqual(shown, [1, 1, 2, 2]);
  // A card gone from the board is forgotten.
  kept.keepOnly([card(2)]);
  await kept.of(card(1, "b"), cards);
  assert.deepEqual(shown, [1, 1, 2, 2, 1]);
});

function boardOf(list: () => Promise<Card[]>, left: number | null) {
  let now = new Date("2026-01-01T10:00:00Z");
  let lists = 0;
  const cards = {
    list: () => {
      lists++;
      return list();
    },
    allowance: () =>
      left === null
        ? null
        : { left, of: 5000, resets: new Date("2026-01-01T11:00:00Z") },
  } as unknown as Cards;
  const work = new BoardWork({
    cards,
    pullRequests: {} as PullRequests,
    jobs: { options: {} } as unknown as Jobs,
    onChange: () => undefined,
    now: () => now,
  });
  return {
    work,
    lists: () => lists,
    later: (ms: number) => {
      now = new Date(now.getTime() + ms);
    },
  };
}

test("when GitHub refuses for now, the board says until when and waits", async () => {
  const until = new Date("2026-01-01T10:40:00Z");
  let refuse = true;
  const board = boardOf(
    () =>
      refuse
        ? Promise.reject(new OverLimit("rate limit", until))
        : Promise.resolve([]),
    null,
  );
  await board.work.refresh();
  assert.match(board.work.view().problem ?? "", /hourly limit .* used up/);
  refuse = false;
  board.later(10 * 60_000);
  await board.work.refresh();
  await board.work.timed();
  assert.equal(board.lists(), 1);
  board.later(31 * 60_000);
  await board.work.refresh();
  assert.equal(board.lists(), 2);
  assert.equal(board.work.view().problem, null);
});

test("while little is left of the limit, timed readings come every half hour; asked ones at once", async () => {
  const board = boardOf(() => Promise.resolve([]), 500);
  await board.work.refresh();
  assert.match(board.work.view().problem ?? "", /every 30 minutes/);
  board.later(15 * 60_000);
  await board.work.timed();
  assert.equal(board.lists(), 1);
  await board.work.refresh();
  assert.equal(board.lists(), 2);
  board.later(31 * 60_000);
  await board.work.timed();
  assert.equal(board.lists(), 3);

  const plenty = boardOf(() => Promise.resolve([]), 4000);
  await plenty.work.refresh();
  await plenty.work.timed();
  assert.equal(plenty.lists(), 2);
  assert.equal(plenty.work.view().problem, null);
});

test("signals close together make one reading", async () => {
  let reads = 0;
  const soon = settler(() => {
    reads++;
  }, 10);
  soon.ask();
  soon.ask();
  soon.ask();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(reads, 1);
  soon.ask();
  soon.cancel();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(reads, 1);
});

test("who is signed in is remembered, and asked again after signing in", async () => {
  const { cli, asked } = countingCli((args) =>
    args[0] === "--version" ? "gh 2" : "me\n",
  );
  const at = Date.now();
  assert.deepEqual(await signedIn(cli, at), { cli: true, login: "me" });
  assert.deepEqual(await signedIn(cli, at + 30 * 60_000), {
    cli: true,
    login: "me",
  });
  assert.equal(asked.length, 2);
  await signedIn(cli, at + 61 * 60_000);
  assert.equal(asked.length, 4);
  forgetSignedIn(cli);
  await signedIn(cli, at + 61 * 60_000);
  assert.equal(asked.length, 6);

  // Nobody signed in: asked again after a minute.
  const nobody = countingCli((args) =>
    args[0] === "--version" ? "gh 2" : new Error("not signed in"),
  );
  assert.deepEqual(await signedIn(nobody.cli, at), { cli: true, login: null });
  await signedIn(nobody.cli, at + 30_000);
  assert.equal(nobody.asked.length, 2);
  await signedIn(nobody.cli, at + 61_000);
  assert.equal(nobody.asked.length, 4);
});

test("the feedback board searches at most once in five minutes, failed or not, and shares a search under way", async () => {
  let searches = 0;
  let fail = true;
  const host = {
    issues: {
      url: "",
      search: () => {
        searches++;
        return Promise.resolve(fail ? null : []);
      },
    },
  } as unknown as CodeHost;
  const board = new FeedbackBoard({ repository: "o/r", host }, "x.json");
  await Promise.all([board.posts(0), board.posts(0)]);
  assert.equal(searches, 1);
  fail = false;
  await board.posts(60_000);
  assert.equal(searches, 1);
  await board.posts(6 * 60_000);
  assert.equal(searches, 2);
});
