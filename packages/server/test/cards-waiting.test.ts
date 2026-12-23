import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { Workspace } from "@software-factory/core";

import { CardControls } from "../src/extensions/factory/builder/card-controls.ts";
import { waitForFolder } from "../src/extensions/factory/builder/folder-busy.ts";
import { heldText } from "../src/extensions/factory/builder/holds.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import { Paused } from "../src/extensions/factory/builder/usage-limit.ts";
import { type Kept, pretendBoard } from "./builder-stage.ts";
import { board, BRANCH, idle, twoComputers } from "./two-computers.ts";

// A card that waits: in To do for its turn, or for a program to end in the
// folder an older Kobble left its work in.

test("Build here: the card stays this factory's in To do until it is built; Back to To do lets go of it", async () => {
  const { a, b } = twoComputers();
  await b.cards.take(7, false);
  await a.cards.takeOver(7);
  await a.cards.settle(board("todo"), idle);
  assert.equal(await b.cards.takenBy(7), "mac");
  assert.equal(await b.cards.take(7, false), "mac");

  const held = markComment(heldText(7, null), "held");
  const kept = new Map<number, Kept>([
    [
      7,
      {
        title: "Hello",
        stage: "doing",
        body: "",
        comments: [{ author: "me", body: held, at: "", where: "card" }],
      },
    ],
  ]);
  const { cards } = pretendBoard(kept);
  const controls = new CardControls(
    cards,
    { ask: () => false } as never,
    { refresh: () => Promise.resolve(), wait: { clear: () => undefined } },
    {
      letGo: (number) => {
        a.cards.letGo(number);
      },
    },
  );
  await controls.backToTodo(7);
  assert.equal(kept.get(7)?.stage, "todo");
  // Not under a job that is still ending.
  await a.cards.settle(board("todo"), new Set([7]));
  assert.equal(await b.cards.takenBy(7), "mac");
  await a.cards.settle(board("todo"), idle);
  assert.equal(await b.cards.take(7, false), null);

  // Taken again later, it is kept again.
  await a.cards.takeOver(7);
  await a.cards.settle(board("todo"), idle);
  assert.equal(await b.cards.takenBy(7), "mac");
});

test(
  "a program left in an older Kobble's folder pauses only its card, said once; closed, the work moves over",
  { skip: process.platform === "win32" },
  async () => {
    const { a } = twoComputers();
    const slot = new Workspace(
      { source: a.source, workspaces: a.copies, baseBranch: "main" },
      "build",
    );
    await slot.prepareSharedBranch(BRANCH);
    writeFileSync(join(slot.path, "half.txt"), "half");
    const left = spawn(
      process.execPath,
      ["-e", "console.log(1); setTimeout(() => {}, 60_000)"],
      { cwd: slot.path, stdio: ["ignore", "pipe", "ignore"] },
    );
    const ended = new Promise((done) => left.once("exit", done));
    try {
      await new Promise((ready) => left.stdout.once("data", ready));
      const taking = async (thread: { body: string }[]) =>
        await waitForFolder({
          card: { number: 7, thread },
          at: { build: () => a.cards.build(7) },
        }).then(
          () => assert.fail("the card was taken"),
          (error: unknown) => error as Paused,
        );
      const pause = await taking([]);
      assert.ok(pause instanceof Paused);
      assert.equal(pause.onlyThisCard, true);
      assert.equal(pause.reason, "folder-busy");
      assert.equal(pause.quiet, false);
      assert.ok(pause.comment().includes(slot.path));
      assert.equal((await taking([{ body: pause.comment() }])).quiet, true);
      // One that starts after the card was taken: the same pause.
      await assert.rejects(a.open(), Paused);
      assert.equal(existsSync(a.copy), false);
    } finally {
      left.kill("SIGKILL");
      await ended;
    }
    assert.equal(
      readFileSync(join(await a.open(), "half.txt"), "utf8"),
      "half",
    );
    assert.equal(existsSync(slot.path), false);
  },
);
