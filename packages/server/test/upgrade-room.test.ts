import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { roomForUpgradeCopy } from "../src/updates/upgrade-room.ts";

// The upgrade's copy waits for room like a build's: tidy first, and when
// there is still too little, the upgrade says so in words.

const GB = 1024 ** 3;
const project = () =>
  join(mkdtempSync(join(tmpdir(), "upgrade-room-")), "shop");

test("with room the upgrade's copy goes ahead", async () => {
  await assert.doesNotReject(
    roomForUpgradeCopy(project(), tmpdir(), () => 50 * GB),
  );
});

test("with too little room it says how much is free, and goes ahead once there is more", async () => {
  let free = 3 * GB;
  await assert.rejects(
    roomForUpgradeCopy(project(), tmpdir(), () => free),
    /could not be made: there is not enough room on the disk: 3\.0 GB is free/,
  );
  free = 40 * GB;
  await assert.doesNotReject(
    roomForUpgradeCopy(project(), tmpdir(), () => free),
  );
});
