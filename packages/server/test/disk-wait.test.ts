import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type PlacedStep, run } from "@software-factory/core";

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
import type { Cards } from "../src/cards/cards.ts";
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

const git = (...args: string[]) => run("git", args);

async function project() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "disk-wait-")));
  const source = join(folder, "shop");
  const copies = join(folder, "shop-factory-copies");
  mkdirSync(source);
  mkdirSync(copies);
  await git("-C", source, "init", "--quiet", "-b", "main");
  writeFileSync(join(source, ".gitignore"), "node_modules\n");
  writeFileSync(join(source, "README.md"), "A shop");
  await git("-C", source, "add", "-A");
  await git(
    "-C",
    source,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "x",
  );
  const at = join(copies, "build");
  await git(
    "-C",
    source,
    "worktree",
    "add",
    "--quiet",
    "-b",
    "factory/issue-3",
    at,
  );
  mkdirSync(join(at, "node_modules"));
  writeFileSync(join(at, "node_modules", "big.js"), "x");
  return { source, copies, at };
}

const nothing = { list: () => Promise.resolve([]) } as unknown as Cards;
const host = { find: () => Promise.resolve(null) } as unknown as CodeHost;

test("with too little room an idle build copy is emptied first, and the card then has room", async () => {
  const p = await project();
  const tidied = () => !existsSync(join(p.at, "node_modules"));
  const room = roomFor(
    { project: p.source, now: () => Date.now() + 3 * 3_600_000 },
    p.copies,
    nothing,
    host,
    { working: () => [] },
  );
  // The disk has room once the copy's packages are gone.
  const free = () => (tidied() ? 40 * GB : 3 * GB);
  assert.equal(await room(free), null);
  assert.equal(tidied(), true);
});

test("when tidying gives too little room the card waits: the free space is told, and a copy in use stays", async () => {
  const p = await project();
  const room = roomFor(
    { project: p.source, now: () => Date.now() + 3 * 3_600_000 },
    p.copies,
    nothing,
    host,
    { working: () => [] },
  );
  assert.equal(await room(() => 2.9 * GB), 2.9 * GB);
  // A copy the factory works in is not touched, room or not.
  const p2 = await project();
  const busy = roomFor(
    { project: p2.source, now: () => Date.now() + 3 * 3_600_000 },
    p2.copies,
    nothing,
    host,
    { working: () => ["build"] },
  );
  await busy(() => 2.9 * GB);
  assert.equal(existsSync(join(p2.at, "node_modules")), true);
});
