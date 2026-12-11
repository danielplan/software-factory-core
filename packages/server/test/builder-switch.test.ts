import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { BoardWork } from "../src/extensions/factory/builder/board-work.ts";
import {
  builderOnIn,
  builderSwitchIn,
  rememberBuilder,
} from "../src/extensions/factory/builder/builder-switch.ts";
import { pretendClaude, project, setUp } from "./builder-stage.ts";

// The builder's switch is remembered on this computer: switched off on a
// laptop that only explores, it stays off after a restart.

test("the builder is on until switched off, and stays as last switched", () => {
  const folder = join(mkdtempSync(join(tmpdir(), "switch-")), "copies");
  assert.equal(builderOnIn(folder), true);
  rememberBuilder(folder, false);
  assert.equal(builderOnIn(folder), false);
  rememberBuilder(folder, false);
  assert.equal(builderOnIn(folder), false);
  rememberBuilder(folder, true);
  assert.equal(builderOnIn(folder), true);
  const board = builderSwitchIn(folder);
  board.rememberBuilder(false);
  assert.equal(builderSwitchIn(folder).building, false);
});

test("switching the builder on the board is remembered; the coach's switch is not", async () => {
  const { copy } = await project();
  const { claude } = pretendClaude(() => "Done.\nSTATUS: done");
  const { board, prs, jobs } = setUp(new Map(), claude, copy, []);
  const told: boolean[] = [];
  const work = new BoardWork({
    cards: board.cards,
    pullRequests: prs.pullRequests,
    jobs,
    onChange: () => undefined,
    building: true,
    rememberBuilder: (on) => told.push(on),
  });
  work.switch("chat", false);
  work.switch("build", false);
  work.stop();
  assert.deepEqual(told, [false]);
});
