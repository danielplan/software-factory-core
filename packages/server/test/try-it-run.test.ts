import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import type { PullRequests } from "../src/code-host.ts";
import {
  markComment,
  type Proof,
  proofMark,
} from "../src/extensions/factory/builder/protocol.ts";
import { Refused } from "../src/refused.ts";
import { TryIts } from "../src/extensions/factory/try-it/run.ts";
import {
  stoppingWhenDecided,
  tryItRoutes,
} from "../src/extensions/factory/try-it/routes.ts";
import { available } from "./copy-with-shop.ts";

// "Try it" on a card in Review (#686): what it does while it starts, runs and
// stops, and the buttons that decide the card.

const ANY = new URL("https://x/");
const REPO = join(import.meta.dirname, "..", "..", "..");

// The lifecycle, with the copy and the products pretended.
function pretended(over: { fail?: string; slow?: Promise<void> } = {}) {
  const log: string[] = [];
  const tries = new TryIts({
    project: "/nowhere/project",
    factory: REPO + "/factory",
    available,
    after: 60_000,
    using: {
      copy: async (_project, number, t) => {
        log.push(`copy ${String(number)}`);
        t.step("copy");
        await over.slow;
        if (over.fail) throw new Refused(over.fail);
        return {
          folder: "/nowhere/project-prototypes/try-1",
          commit: "abcdef0123",
        };
      },
      open: () => {
        log.push("open");
        return Promise.resolve({
          started: [
            {
              id: "dashboard",
              address: "http://127.0.0.1:20099/",
              screen: true,
            },
          ],
          stop: () => {
            log.push("stopped");
            return Promise.resolve();
          },
        });
      },
      situation: () => Promise.resolve({ open: "/explore/X-9", problem: null }),
    },
  });
  return { tries, log };
}

const settledState = async (tries: TryIts, number: number) => {
  for (let i = 0; i < 200 && tries.view(number).state === "starting"; i++)
    await new Promise((done) => setTimeout(done, 5));
  return tries.view(number);
};

test("pressing Try it starts the card's version once and opens the same one again, until it is stopped", async () => {
  const { tries, log } = pretended();
  const first = tries.start(9);
  assert.equal(first.state, "starting");
  assert.equal(first.step, "copy");
  const running = await settledState(tries, 9);
  assert.equal(running.state, "running");
  assert.equal(running.url, "http://127.0.0.1:20099/explore/X-9");
  assert.equal(running.commit, "abcdef0123");
  assert.equal(tries.start(9).url, running.url);
  assert.deepEqual(log, ["copy 9", "open"]);
  // Another card has a copy of its own.
  assert.equal(tries.view(10).state, "idle");
  await tries.stop(9);
  assert.equal(tries.view(9).state, "idle");
  assert.deepEqual(log, ["copy 9", "open", "stopped"]);
});

test("a copy that cannot start says why in words, and pressing again tries again", async () => {
  const bad = pretended({ fail: "The card's version is not pushed yet." });
  bad.tries.start(9);
  const failed = await settledState(bad.tries, 9);
  assert.equal(failed.state, "failed");
  assert.equal(failed.problem, "The card's version is not pushed yet.");
  assert.equal(failed.url, null);
  assert.equal(bad.tries.start(9).state, "starting");
  assert.equal(bad.log.filter((line) => line === "copy 9").length, 2);
});

test("a copy nobody uses for an hour stops by itself; using it starts the hour again", async () => {
  const log: string[] = [];
  const tries = new TryIts({
    project: "/nowhere/project",
    factory: REPO + "/factory",
    available,
    after: 1000,
    using: {
      copy: () =>
        Promise.resolve({ folder: "/nowhere/p/try-1", commit: "abc" }),
      open: () =>
        Promise.resolve({
          started: [
            {
              id: "dashboard",
              address: "http://127.0.0.1:20099/",
              screen: true,
            },
          ],
          stop: () => {
            log.push("stopped");
            return Promise.resolve();
          },
        }),
      situation: () => Promise.resolve({ open: "", problem: null }),
    },
  });
  tries.start(9);
  await settledState(tries, 9);
  const until = tries.view(9).until;
  assert.ok(until);
  // Past the first hour only when both waits are added up, with room for a
  // busy computer to be late on each.
  await new Promise((done) => setTimeout(done, 600));
  tries.touch(9);
  await new Promise((done) => setTimeout(done, 600));
  assert.equal(tries.view(9).state, "running");
  await new Promise((done) => setTimeout(done, 1200));
  assert.equal(tries.view(9).state, "idle");
  assert.deepEqual(log, ["stopped"]);
});

test("stopping while it starts leaves nothing running", async () => {
  let release: () => void = () => {};
  const slow = new Promise<void>((done) => {
    release = done;
  });
  const { tries, log } = pretended({ slow });
  tries.start(9);
  const stopping = tries.stop(9);
  release();
  await stopping;
  assert.equal(tries.view(9).state, "idle");
  assert.equal(log.includes("open"), false);
});

const review = (proof: Proof) => ({
  body: markComment(`Built.\n\n${proofMark(proof)}`, "review-ready"),
});
const PROOF: Proof = {
  promises: [
    {
      promise: "Doodle asks back.",
      verdict: "not-proven",
      why: "Taste.",
      short: "Doodle's first answer",
      tryIt: "Send the idea.",
      see: "A question back.",
      screenshots: [],
    },
  ],
};

function board(stage = "review") {
  const said: string[] = [];
  const moved: string[] = [];
  const cards = {
    show: () => Promise.resolve({ stage, comments: [review(PROOF)] }),
    comment: (_n: number, text: string) => {
      said.push(text);
      return Promise.resolve();
    },
    move: (_n: number, to: string) => {
      moved.push(to);
      return Promise.resolve();
    },
  } as unknown as Cards;
  const codeHost = () =>
    ({
      find: () =>
        Promise.resolve({ number: 9, url: "u", state: "OPEN", draft: false }),
    }) as unknown as PullRequests;
  return { cards, said, moved, codeHost };
}

test("the routes: only a card in Review is tried; a step that does not work goes back with the step and the owner's words, and stops the copy", async () => {
  const { tries, log } = pretended();
  const b = board();
  const routes = stoppingWhenDecided(
    tryItRoutes(() => ({ cards: b.cards }), b.codeHost, tries),
    tries,
  );
  const call = (path: string, body: unknown, method = "POST") =>
    routes[`${method} /api/kobble/factory/${path}`]?.(
      body,
      ANY,
    ) as Promise<unknown>;
  await call("try-it", { number: 9 });
  await settledState(tries, 9);
  assert.equal(tries.view(9).state, "running");
  // Without words nothing is sent back.
  await assert.rejects(
    call("try-it/send-back", { number: 9, step: 0, words: " " }),
    Refused,
  );
  await assert.rejects(
    call("try-it/send-back", { number: 9, step: 4, words: "x" }),
    Refused,
  );
  assert.deepEqual(b.moved, []);
  await call("try-it/send-back", {
    number: 9,
    step: 0,
    words: "It said nothing.",
  });
  assert.deepEqual(b.moved, ["todo"]);
  assert.match(b.said[0] ?? "", /Doodle's first answer/);
  assert.match(b.said[0] ?? "", /It said nothing\./);
  assert.equal(tries.view(9).state, "idle");
  assert.ok(log.includes("stopped"));
  // A card that is not in Review is not tried.
  const doing = board("doing");
  const other = tryItRoutes(
    () => ({ cards: doing.cards }),
    doing.codeHost,
    tries,
  );
  await assert.rejects(
    Promise.resolve(
      other["POST /api/kobble/factory/try-it"]?.({ number: 9 }, ANY),
    ),
    Refused,
  );
});

test("a card's decision (merge, I tried it, check again, send back) stops its copy", async () => {
  const { tries } = pretended();
  tries.start(9);
  await settledState(tries, 9);
  const routes = stoppingWhenDecided(
    {
      "POST /api/kobble/factory/tried": () => ({ tried: 9 }),
      "GET /api/kobble/factory/card": () => ({}),
    },
    tries,
  );
  await routes["GET /api/kobble/factory/card"]?.({ number: 9 }, ANY);
  assert.equal(tries.view(9).state, "running");
  await routes["POST /api/kobble/factory/tried"]?.({ number: 9 }, ANY);
  assert.equal(tries.view(9).state, "idle");
});
