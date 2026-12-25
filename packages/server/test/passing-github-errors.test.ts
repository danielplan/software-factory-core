import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import {
  CALL_WITHIN_MS,
  codeHostCall,
  passing,
  RETRY_WAITS_MS,
  TRYING_AGAIN,
} from "../src/code-host-calls.ts";
import { onlyPullRequestLeft } from "../src/extensions/factory/builder/only-pull-request.ts";
import {
  markComment,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import { OverLimit, Refused, Slow } from "../src/refused.ts";
import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild } from "./step-prompts.ts";

// A passing GitHub error (a TLS handshake that timed out, a 5xx, GitHub
// silent for a minute) costs a short wait, never a run or finished work:
// the take step and opening the pull request try again, and a card that is
// still not through pauses with its run closed.

const instantly = () => Promise.resolve();
const TLS = new Error(
  'Post "https://api.github.com/graphql": net/http: TLS handshake timeout',
);

test("a call is tried again with a growing wait while GitHub fails in passing, and ends as Slow when it keeps failing", async () => {
  const waited: number[] = [];
  const said: string[] = [];
  const call = codeHostCall({
    onActivity: (line) => said.push(line),
    wait: (ms) => {
      waited.push(ms);
      return Promise.resolve();
    },
  });
  let tries = 0;
  const answer = await call(() => {
    tries++;
    return tries < 3 ? Promise.reject(TLS) : Promise.resolve("ok");
  });
  assert.equal(answer, "ok");
  assert.deepEqual(waited, RETRY_WAITS_MS.slice(0, 2));
  assert.ok(waited[0] !== undefined && waited[1] !== undefined);
  assert.ok(waited[0] < waited[1]);
  assert.deepEqual(said, [TRYING_AGAIN, TRYING_AGAIN]);

  tries = 0;
  await assert.rejects(
    call(() => {
      tries++;
      return Promise.reject(new Error("HTTP 502: Bad Gateway"));
    }),
    Slow,
  );
  assert.equal(tries, RETRY_WAITS_MS.length + 1);
});

test("what is not a passing error goes through at once, untried again", async () => {
  const call = codeHostCall({ onActivity: () => undefined, wait: instantly });
  for (const error of [
    new Refused("no commits"),
    new OverLimit("API rate limit exceeded"),
    new Error("HTTP 404: Not Found"),
  ]) {
    let tries = 0;
    await assert.rejects(
      call(() => {
        tries++;
        return Promise.reject(error);
      }),
      error,
    );
    assert.equal(tries, 1);
    assert.equal(passing(error), false);
  }
  assert.equal(passing(new Slow("late")), true);
  assert.equal(passing(TLS), true);
});

test("a call's time is counted from the call, not from an earlier moment", async () => {
  // The clock jumped an hour forward before the call: its time is not used
  // up. The timer rings at 20 ms, finds the call 0 ms old on the clock and
  // is set again; the call answers at 60 ms.
  let clock = 0;
  const call = codeHostCall({
    onActivity: () => undefined,
    wait: instantly,
    now: () => clock,
    within: 20,
  });
  clock += 60 * 60_000;
  const answer = await call(
    () =>
      new Promise<string>((done) =>
        setTimeout(() => {
          done("late");
        }, 60),
      ),
  );
  assert.equal(answer, "late");

  // A call that does take longer than its time, on the clock, is Slow.
  let hung = 0;
  const stuck = codeHostCall({
    onActivity: () => undefined,
    wait: instantly,
    now: () => clock,
    within: 20,
    waits: [],
  });
  await assert.rejects(
    stuck(() => {
      hung++;
      setTimeout(() => {
        clock += 60_000;
      }, 10);
      return new Promise<never>(() => undefined);
    }),
    Slow,
  );
  assert.equal(hung, 1);
  assert.equal(CALL_WITHIN_MS, 60_000);
});

const agreed = (title: string): Kept => ({
  title,
  stage: "todo",
  body: withPlan("Do it.", "Add a file."),
  comments: [],
});

const building = (file: string) =>
  pretendClaude((options) => {
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", file), "New");
    return "Done.\nSTATUS: done";
  });

test("a take that fails in passing once is tried again, and the card is built", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[2, agreed("Take twice")]]);
  const { claude } = building("TWO.md");
  const { work, board, prs } = setUp(kept, claude, copy, [], 1, {
    wait: instantly,
  });
  const move = board.cards.move;
  let failed = 0;
  board.cards.move = (number, stage) => {
    if (stage === "doing" && failed++ === 0) return Promise.reject(TLS);
    return move(number, stage);
  };
  work.switch("build", true);
  await settled(work);
  work.stop();

  assert.equal(failed, 2);
  assert.equal(kept.get(2)?.stage, "review");
  assert.equal(prs.made.length, 1);
});

test("a take that keeps failing pauses the card for ten minutes and closes its run at once", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[3, agreed("Never taken")]]);
  const { claude, prompts } = building("THREE.md");
  const { work, board, runs } = setUp(kept, claude, copy, [], 1, {
    wait: instantly,
  });
  board.cards.move = () => Promise.reject(TLS);
  work.switch("build", true);
  await settled(work);
  work.stop();

  const last = kept.get(3)?.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "paused");
  assert.match(last, /GitHub didn't answer in time/);
  assert.equal(kept.get(3)?.stage, "todo");
  assert.ok(!kept.get(3)?.labels?.includes(STUCK_LABEL));
  assert.equal(prompts.length, 0);
  const taken = readRuns(runs).filter((one) => one.card === 3);
  assert.equal(taken.length, 1);
  const run = taken.at(0);
  assert.ok(run);
  assert.notEqual(run.ended, null);
  assert.deepEqual(
    run.steps.map((one) => [one.step, one.outcome]),
    [["take", "stopped"]],
  );
});

// The code host's pull request opening fails with `error` for its first
// `times` tries.
async function openFailing(error: Error, times: number) {
  const { copy } = await project();
  const kept = new Map<number, Kept>([[4, agreed("Open it")]]);
  const { claude, prompts } = building("FOUR.md");
  // An hour before the board's clock, ticking: a pause ends at once for
  // the board, so the card is taken again when the first job pauses, and
  // each run starts at a moment of its own.
  let tick = -3_600_000;
  const { work, prs, checks, runs } = setUp(kept, claude, copy, [], 1, {
    wait: instantly,
    now: () => new Date(tick++),
  });
  const open = prs.pullRequests.open;
  const seen = { tries: 0, prompts: -1, checks: -1 };
  prs.pullRequests.open = (opening) => {
    if (++seen.tries <= times) {
      seen.prompts = prompts.length;
      seen.checks = checks.length;
      return Promise.reject(error);
    }
    return open(opening);
  };
  work.switch("build", true);
  await settled(work);
  work.stop();
  return { kept, prs, checks, prompts, runs, seen };
}

test("a server error when the pull request is created is tried again, and its checks do not run again", async () => {
  const { kept, prs, checks, seen } = await openFailing(
    new Error("pull request create failed: HTTP 502: Bad Gateway"),
    1,
  );
  assert.equal(seen.tries, 2);
  assert.equal(prs.made.length, 1);
  assert.equal(kept.get(4)?.stage, "review");
  assert.equal(checks.filter((one) => one === "npm test").length, 1);
});

test("a pull request GitHub still cannot open pauses the card, and the next try only opens it", async () => {
  // Down for the first job's tries (four), up for the next.
  const { kept, prs, checks, prompts, runs, seen } = await openFailing(
    new Error("pull request create failed: HTTP 500: Internal Server Error"),
    4,
  );
  const paused = (kept.get(4)?.comments ?? []).filter(
    (m) => readNote(m.body) === "paused",
  );
  assert.equal(paused.length, 1);
  assert.equal(seen.tries, 5);
  assert.equal(prs.made.length, 1);
  assert.equal(kept.get(4)?.stage, "review");
  // Nothing was built or checked again: no more turns, no more checks.
  assert.equal(prompts.length, seen.prompts);
  assert.equal(checks.length, seen.checks);
  assert.equal(checks.filter((one) => one === "npm test").length, 1);
  // The first run stopped at the pull request, closed; the second only
  // took the card and opened it.
  const made = readRuns(runs).filter((one) => one.card === 4);
  assert.equal(made.length, 2);
  assert.ok(made.every((one) => one.ended !== null));
  const [first, second] = made;
  assert.ok(first && second);
  assert.deepEqual(first.steps.at(-1)?.step, "pull-request");
  assert.equal(first.steps.at(-1)?.outcome, "stopped");
  assert.deepEqual(
    second.steps.map((one) => one.step),
    ["take", "checks", "pull-request", "proven"],
  );
  assert.equal(second.pullRequestLeft, undefined);
});

test("only the pull request is left only while the owner wrote nothing since and the branch is where the checks passed", async () => {
  const left = { head: "abc", description: "Built." };
  const thread = (...bodies: string[]) =>
    bodies.map((body) => ({
      author: "x",
      body,
      at: now(),
      where: "card" as const,
    }));
  const at = (head: string) => ({
    build: () =>
      Promise.resolve({
        path: "/nowhere",
        prepareSharedBranch: () => Promise.resolve(),
        heldElsewhere: () => Promise.resolve(null),
        head,
      }),
  });
  const quiet = thread(markComment("Paused.", "paused"));
  const said = thread(markComment("Paused.", "paused"), "Change the colour.");
  assert.equal(
    await onlyPullRequestLeft({ number: 4, thread: quiet }, null, at("abc")),
    false,
  );
  assert.equal(
    await onlyPullRequestLeft({ number: 4, thread: said }, left, at("abc")),
    false,
  );
  // Not a repository: the branch cannot be read, so the whole line runs.
  assert.equal(
    await onlyPullRequestLeft({ number: 4, thread: quiet }, left, at("abc")),
    false,
  );
});
