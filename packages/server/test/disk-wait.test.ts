import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { PlacedStep } from "@software-factory/core";

import {
  BuildLine,
  type LineTools,
} from "../src/extensions/factory/builder/build-line.ts";
import {
  type BoardCard,
  decide,
} from "../src/extensions/factory/builder/decide.ts";
import { DISK_WAIT_MS } from "../src/extensions/factory/builder/disk-pause.ts";
import {
  readNote,
  reasonOf,
} from "../src/extensions/factory/builder/protocol.ts";
import { roomFor } from "../src/extensions/factory/builder/tidy-copies.ts";
import { Paused } from "../src/extensions/factory/builder/usage-limit.ts";
import type { CodeHost, Message } from "../src/code-host.ts";

// A disk with too little room: the factory tidies first; when that is not
// enough the card waits in To do and says why, once, and carries on by
// itself when there is room. It is a pause, never a stuck card.

const GB = 1024 ** 3;
const NOW = new Date("2026-12-16T10:00:00Z");

function boardCard(over: Partial<BoardCard> = {}): BoardCard {
  return {
    number: 7,
    title: "Low fuel banner",
    url: "https://github.com/o/r/issues/7",
    body: "",
    stage: "todo",
    closed: false,
    agreedInText: true,
    waitsFor: [],
    thread: [],
    pullRequest: null,
    awaitsAnswer: false,
    labels: [],
    stuck: false,
    ...over,
  };
}

const said = (body: string): Message => ({
  author: "factory",
  body,
  at: "2026-12-16T09:00:00Z",
  where: "card",
});

// The take step, with a disk that has `free` bytes after tidying.
function taking(free: number | null, card = boardCard()) {
  const moves: string[] = [];
  const comments: string[] = [];
  const tools = {
    card,
    now: () => NOW,
    byHand: () => Promise.resolve(false),
    at: { build: () => Promise.resolve({}) },
    room: () => Promise.resolve(free),
    codeHost: { find: () => Promise.resolve(null) },
    say: (text: string) => {
      comments.push(text);
      return Promise.resolve();
    },
    cards: {
      move: (_: number, stage: string) => {
        moves.push(stage);
        return Promise.resolve();
      },
      show: () => Promise.resolve({ comments: [] }),
      assign: () => Promise.resolve(),
    },
    onActivity: () => undefined,
  } as unknown as LineTools;
  const take = { id: "take", name: "Take" } as PlacedStep;
  return {
    run: () => new BuildLine(tools).run(take, { report: null } as never),
    moves,
    comments,
  };
}

test("a card does not start while the disk has too little room: it waits, with the reason, and is not moved", async () => {
  const waiting = taking(2.9 * GB);
  const caught = await waiting.run().then(
    () => null,
    (error: unknown) => error,
  );
  assert.ok(caught instanceof Paused);
  assert.equal(caught.reason, "disk-full");
  assert.equal(caught.onlyThisCard, false);
  assert.match(caught.why, /2\.9 GB is free/);
  assert.equal(caught.until.getTime(), NOW.getTime() + DISK_WAIT_MS);
  assert.equal(caught.quiet, false);
  assert.match(
    caught.comment(),
    /Waiting for room on the disk: 2\.9 GB is free/,
  );
  assert.match(caught.comment(), /needs 10\.0 GB/);
  assert.equal(readNote(caught.comment()), "paused");
  assert.equal(reasonOf(caught.comment()), "disk-full");
  // Still in To do: not moved, no start written.
  assert.deepEqual(waiting.moves, []);
  assert.deepEqual(waiting.comments, []);
});

test("with room the card is taken as before", async () => {
  const roomy = taking(null);
  assert.deepEqual(await roomy.run(), { kind: "pass" });
  assert.deepEqual(roomy.moves, ["doing"]);
});

test("the wait is said once on the card; the owner's word makes it say so again", async () => {
  const pause = (thread: Message[]) =>
    taking(2 * GB, boardCard({ thread }))
      .run()
      .then(
        () => assert.fail("the card was taken"),
        (error: unknown) => error as Paused,
      );
  const first = await pause([]);
  assert.equal(first.quiet, false);
  const thread = [said(first.comment())];
  assert.equal((await pause(thread)).quiet, true);
  const spoke: Message = { ...said("try now"), author: "owner" };
  assert.equal((await pause([...thread, spoke])).quiet, false);
});

test("a card that waits for room is not started again before the wait ends, and is not stuck", () => {
  const until = new Date(NOW.getTime() + DISK_WAIT_MS);
  const body = new Paused(
    until,
    "Waiting.",
    false,
    "why",
    "disk-full",
  ).comment();
  const card = boardCard({ thread: [said(body)] });
  const during = decide([card], new Set(), NOW);
  assert.deepEqual(during.jobs, []);
  assert.deepEqual(during.stuck, []);
  const after = decide([card], new Set(), new Date(until.getTime() + 1));
  assert.deepEqual(
    after.jobs.map((job) => job.number),
    [7],
  );
});

test("too little room: the copies are tidied, and the free space is told when that was not enough", async () => {
  const folder = mkdtempSync(join(tmpdir(), "disk-wait-"));
  const host = { find: () => Promise.resolve(null) } as unknown as CodeHost;
  const room = roomFor({ project: folder }, `${folder}-factory-copies`, host);
  assert.equal(await room(() => 2.9 * GB), 2.9 * GB);
  let asked = 0;
  assert.equal(await room(() => (asked++ === 0 ? 3 * GB : 40 * GB)), null);
});
