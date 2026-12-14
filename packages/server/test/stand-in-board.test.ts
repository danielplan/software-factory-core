import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore, readProduct } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { cardsFor } from "../src/cards/cards-for.ts";
import { waitingPause } from "../src/extensions/factory/builder/decide.ts";
import { localAddOn } from "../src/extensions/local/index.ts";

// The stand-in board the demo server's product.json declares
// (scripts/kobble-demo-board.ts): the real "This computer" board with cards
// in In progress, each paused for another reason, so the feature check can
// click a paused card through.

const REPO = join(import.meta.dirname, "..", "..", "..");

test("the server declares the stand-in board, switched on by its own setting", () => {
  const read = readProduct(join(REPO, "packages", "server", "product.json"));
  assert.ok("product" in read);
  assert.deepEqual(read.product.standIns?.env, { KOBBLE_STAND_IN_BOARD: "1" });
});

test("the seeded demo project has one paused card for each reason and an older pause with none", () => {
  const project = mkdtempSync(join(tmpdir(), "stand-in-board-"));
  try {
    cpSync(join(REPO, "examples", "acme"), project, { recursive: true });
    for (const args of [
      ["init", "-q", "-b", "main"],
      ["add", "-A"],
      [
        "-c",
        "user.name=T",
        "-c",
        "user.email=t@localhost",
        "commit",
        "-qm",
        "Demo",
      ],
    ])
      spawnSync(GIT, args, { cwd: project });
    const seeded = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--disable-warning=ExperimentalWarning",
        join(REPO, "scripts", "kobble-demo-board.ts"),
        project,
      ],
      { cwd: REPO, encoding: "utf8" },
    );
    assert.equal(seeded.status, 0, seeded.stderr);

    const factory = join(project, "factory");
    const found = cardsFor(factory, { local: localAddOn().tasks! });
    assert.ok(!("problem" in found));
    const reasons = new KobbleStore(factory)
      .all("cards")
      // The four this script seeds, not the example's own board.
      .filter((card) => card.number <= 4)
      .map((card) => ({
        stage: card.stage,
        pause: waitingPause(card.comments, new Date()),
      }))
      .map((one) => (one.stage === "doing" ? one.pause?.reason : "off"));
    assert.deepEqual(reasons, [
      "usage-limit",
      "github-slow",
      "github-limit",
      null,
    ]);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
