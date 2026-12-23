import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type Claude, type RunOptions, run } from "@software-factory/core";

import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import {
  type BuildCopy,
  builderTurn,
} from "../src/extensions/factory/builder/turn.ts";
import {
  Paused,
  unreachable,
} from "../src/extensions/factory/builder/usage-limit.ts";

import { finishing, withFinish } from "./pretend-finish.ts";

// Claude out of reach after the computer slept (an address lookup that
// failed): the build waits a little and goes on in the same conversation, a
// few times; when the network is still gone, the card pauses and keeps its
// work. Real errors still stop the build.

const LOOKUP = "API Error: Unable to connect to API (ENOTFOUND)";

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

async function copy(): Promise<BuildCopy> {
  const path = mkdtempSync(join(tmpdir(), "unreachable-"));
  await run("git", ["-C", path, "init", "--quiet"]);
  return {
    path,
    prepareSharedBranch: () => Promise.resolve(),
    workOnMain: () => Promise.resolve(false),
    heldElsewhere: () => Promise.resolve(null),
    bringInMain: () => Promise.resolve([]),
    clashing: () => Promise.resolve([]),
    abortMerge: () => Promise.resolve(),
  };
}

type Answer = { ok: true; text: string } | { ok: false; error: string };

// A Claude that gives these answers in turn, and keeps what it was asked.
function answering(answers: Answer[]) {
  const asked: RunOptions[] = [];
  const claude: Claude = {
    run: (options) => {
      asked.push(options);
      const answer = answers.shift() ?? { ok: false, error: "no answer left" };
      if (answer.ok) options.onActivity("Reading");
      return Promise.resolve(
        answer.ok
          ? { ok: true, text: answer.text }
          : { ok: false, text: "", error: answer.error },
      );
    },
  };
  return { claude, asked };
}

function turnWith(claude: Claude, build: BuildCopy, waits = [0, 0, 0]) {
  return withFinish(build.path, (finish) =>
    builderTurn({
      claude: finishing(claude),
      finish,
      copy: build,
      card: CARD,
      prompt: "Build it.",
      onActivity: () => {},
      model: undefined,
      timeLimitMs: 1000,
      host: { originProblem: () => Promise.resolve(null), fileLink: () => "" },
      now: new Date("2026-12-14T22:00:00Z"),
      unreachableWaitsMs: waits,
      conversation: { id: "conversation-7", resume: true },
    }),
  );
}

test("a build whose run ends with a lookup error goes on in the same conversation", async () => {
  const { claude, asked } = answering([
    { ok: false, error: LOOKUP },
    { ok: true, text: "Built.\nSTATUS: done" },
  ]);
  const result = await turnWith(claude, await copy());
  assert.equal(result.status, "done");
  assert.equal(asked.length, 2);
  assert.deepEqual(
    asked.map((one) => one.session),
    [
      { id: "conversation-7", resume: true },
      { id: "conversation-7", resume: true },
    ],
  );
  assert.match(asked[1]?.prompt ?? "", /connection to Claude was lost/);
  assert.match(asked[1]?.prompt ?? "", /Build it\./);
});

test("a first run that never began is tried again as a new conversation", async () => {
  const { claude, asked } = answering([
    { ok: false, error: LOOKUP },
    { ok: true, text: "Built.\nSTATUS: done" },
  ]);
  const build = await copy();
  const result = await withFinish(build.path, (finish) =>
    builderTurn({
      claude: finishing(claude),
      finish,
      copy: build,
      card: CARD,
      prompt: "Build it.",
      onActivity: () => {},
      model: undefined,
      timeLimitMs: 1000,
      host: { originProblem: () => Promise.resolve(null), fileLink: () => "" },
      now: new Date(),
      unreachableWaitsMs: [0],
      conversation: { id: "fresh-7", resume: false },
    }),
  );
  assert.equal(result.status, "done");
  assert.deepEqual(
    asked.map((one) => one.session?.resume),
    [false, false],
  );
  assert.match(asked[1]?.prompt ?? "", /approved work/);
  assert.doesNotMatch(asked[1]?.prompt ?? "", /connection to Claude was lost/);
});

test("with the network gone for good the card pauses, and keeps its work", async () => {
  const { claude, asked } = answering(
    Array.from({ length: 10 }, () => ({ ok: false as const, error: LOOKUP })),
  );
  const caught = await turnWith(claude, await copy()).then(
    () => null,
    (error: unknown) => error,
  );
  assert.ok(caught instanceof Paused);
  assert.equal(caught.reason, "claude-unreachable");
  assert.equal(caught.onlyThisCard, true);
  assert.equal(asked.length, 4);
  assert.match(caught.comment(), /Claude could not be reached/);
  assert.equal(readNote(caught.comment()), "paused");
});

test("a real error stops the build as before, without waiting", async () => {
  const { claude, asked } = answering([
    { ok: false, error: "API Error: 400 invalid request" },
  ]);
  const result = await turnWith(claude, await copy());
  assert.equal(result.status, "failed");
  assert.equal(asked.length, 1);
});

test("what counts as Claude out of reach", () => {
  for (const error of [
    LOOKUP,
    "getaddrinfo ENOTFOUND api.anthropic.com",
    "getaddrinfo EAI_AGAIN api.anthropic.com",
    "API Error: Connection error.",
    "fetch failed",
    "read ECONNRESET",
  ])
    assert.equal(unreachable(error), true, error);
  for (const error of [
    "spawn claude ENOENT",
    "You've hit your session limit",
    "API Error: 400 invalid request",
    "Claude stopped (exit code 1).",
    undefined,
  ])
    assert.equal(unreachable(error), false, String(error));
});
