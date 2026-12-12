import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { answer, type Cli, type Ran } from "../src/github-cli.ts";
import { githubPullRequests } from "../src/extensions/github/pull-requests.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import { withPlan } from "../src/cards/cards.ts";
import { OverLimit, Refused, Slow } from "../src/refused.ts";
import {
  Paused,
  pauseOf,
} from "../src/extensions/factory/builder/usage-limit.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// GitHub answering too late (a slow network, or GitHub slow for a moment)
// is not a card's failure: a pull request it made anyway is found, it is
// asked once more, and otherwise only the card waits a little.

const opening = {
  branch: "factory/issue-4",
  base: "main",
  title: "Four",
  body: "Built.",
  draft: false,
};
const open = [
  {
    number: 9,
    url: "https://x/pull/9",
    state: "OPEN",
    isDraft: false,
    mergeable: "MERGEABLE",
  },
];

// A GitHub CLI that answers each "pr create" and "pr list" in turn.
function cliOf(creates: Ran[], lists: unknown[][]) {
  const asked: string[] = [];
  const cli: Cli = {
    run: (args) => {
      const verb = args.slice(0, 2).join(" ");
      asked.push(verb);
      if (verb === "pr create")
        return Promise.resolve(
          creates.shift() ?? { code: 0, out: "", err: "" },
        );
      return Promise.resolve({
        code: 0,
        out: JSON.stringify(lists.shift() ?? []),
        err: "",
      });
    },
    start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
  };
  return { cli, asked };
}

const late: Ran = {
  code: 1,
  out: "",
  err: "GitHub didn't answer within 60 seconds",
  late: true,
};

test("an answer that came too late is Slow, apart from a refusal", () => {
  assert.throws(() => answer(late), Slow);
  assert.throws(
    () => answer({ code: 1, out: "", err: "not found" }),
    (error) => error instanceof Refused && !(error instanceof Slow),
  );
});

test("opening a pull request GitHub made but answered too late finds it, without opening another", async () => {
  const { cli, asked } = cliOf([late], [open]);
  const made = await githubPullRequests(cli, "o/r").open(opening);
  assert.equal(made.number, 9);
  assert.deepEqual(asked, ["pr create", "pr list"]);
});

test("one already open on the branch is the one, and a slow GitHub that made none is asked once more", async () => {
  const already = cliOf(
    [{ code: 1, out: "", err: "a pull request for branch already exists" }],
    [open],
  );
  assert.equal(
    (await githubPullRequests(already.cli, "o/r").open(opening)).number,
    9,
  );
  const again = cliOf([late], [[], open]);
  assert.equal(
    (await githubPullRequests(again.cli, "o/r").open(opening)).number,
    9,
  );
  assert.deepEqual(again.asked, [
    "pr create",
    "pr list",
    "pr create",
    "pr list",
  ]);
  const refused = cliOf([{ code: 1, out: "", err: "no commits" }], [[]]);
  await assert.rejects(
    githubPullRequests(refused.cli, "o/r").open(opening),
    /no commits/,
  );
  assert.deepEqual(refused.asked, ["pr create", "pr list"]);
});

// Card 4 built and ready for its pull request, which GitHub then refuses
// with \`refusal\`: the board's card and the builder's view afterwards.
async function openRefused(refusal: Error) {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      4,
      {
        title: "Four",
        stage: "todo",
        body: withPlan("Four.", "Add FOUR.md."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "FOUR.md"), "x");
    return "Built.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, [], 1, {
    wait: () => Promise.resolve(),
  });
  prs.pullRequests.open = () => Promise.reject(refusal);
  work.switch("build", true);
  await settled(work);
  const last = kept.get(4)?.comments.at(-1)?.body ?? "";
  return {
    last,
    stage: kept.get(4)?.stage,
    problem: work.view().builder.problem ?? null,
  };
}

test("GitHub too slow while building pauses only that card, which carries on by itself, never stuck", async () => {
  const { last, stage, problem } = await openRefused(
    new Slow("GitHub didn't answer within 60 seconds"),
  );
  assert.equal(readNote(last), "paused");
  assert.match(last, /GitHub didn't answer in time/);
  assert.equal(stage, "doing");
  assert.equal(problem, null);
});

test("GitHub's hourly limit used up while building pauses every card until it fills up, never stuck", async () => {
  const { last, stage, problem } = await openRefused(
    new Error("GraphQL: API rate limit already exceeded for user ID 35629612."),
  );
  assert.equal(readNote(last), "paused");
  assert.match(last, /hourly limit/);
  assert.equal(stage, "doing");
  assert.match(problem ?? "", /GitHub's hourly limit/);
});

test("a step's error: GitHub slow or over its limit is a pause, anything else stays", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const until = new Date("2026-12-10T12:40:00Z");
  const over = pauseOf(new OverLimit("rate limit exceeded", until), now);
  assert.ok(over instanceof Paused && !over.onlyThisCard);
  assert.equal(over.until.getTime(), until.getTime());
  const slow = pauseOf(new Slow("late"), now);
  assert.ok(slow instanceof Paused && slow.onlyThisCard);
  const other = new Error("no commits");
  assert.equal(pauseOf(other, now), other);
});

// Seen on the build line: a 504 from GitHub (record-learnings), its query
// service failing once (pull request), a dropped connection (fix-checks).
test("a hiccup at GitHub is slow: the card pauses instead of failing", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  for (const said of [
    "HTTP 504: Gateway Timeout (https://api.github.com/graphql)",
    "Something went wrong while executing your query. Please include `A1B2` when reporting this issue.",
    "error connecting to api.github.com",
    "fatal: unable to access 'https://github.com/o/r.git/': Could not resolve host: github.com",
  ]) {
    assert.throws(() => answer({ code: 1, out: "", err: said }), Slow);
    const paused = pauseOf(new Error(said), now);
    assert.ok(paused instanceof Paused && paused.onlyThisCard, said);
  }
  assert.throws(
    () => answer({ code: 1, out: "", err: "HTTP 404: Not Found" }),
    (error) => error instanceof Refused && !(error instanceof Slow),
  );
});

// Seen at the start of a step: git fetching from GitHub got a 502, in
// git's own words, and the card stopped as stuck.
test("a hiccup at GitHub in git's words is slow too", () => {
  const now = new Date("2026-12-11T12:00:00Z");
  for (const said of [
    "git -C /copies/build fetch failed: fatal: unable to access 'https://github.com/o/r.git/': The requested URL returned error: 502",
    "git -C /copies/build push failed: error: RPC failed; HTTP 503 curl 22 The requested URL returned error: 503",
    "git -C /copies/build fetch failed: ssh: connect to host github.com port 22: Operation timed out",
    "git -C /copies/build fetch failed: remote: Internal Server Error",
  ]) {
    const paused = pauseOf(new Error(said), now);
    assert.ok(paused instanceof Paused && paused.onlyThisCard, said);
  }
  const denied = new Error(
    "git -C /copies/build fetch failed: fatal: unable to access 'https://github.com/o/r.git/': The requested URL returned error: 403",
  );
  assert.equal(pauseOf(denied, now), denied);
});
