import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { COMPANY_FILE, FACTORY_FOLDER } from "@software-factory/core";

import { servedUpdates } from "../src/updates/served.ts";
import { waitTime } from "./waiting.ts";

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

// Kobble's own factory runs the release it pins while its folder follows
// main: Settings › Updates says how many merged changes the next release
// brings (#636).
// What `read` says once it says `wanted`, or once the wait is over.
async function settled(
  read: () => Promise<number>,
  wanted: number,
): Promise<number> {
  const inTime = waitTime();
  let now = await read();
  while (now !== wanted && inTime()) {
    await new Promise((resolve) => setTimeout(resolve, 5));
    now = await read();
  }
  return now;
}

test("the view says how many changes are merged since the running release, counted after each look", async () => {
  const project = mkdtempSync(join(tmpdir(), "updates-unreleased-"));
  made.push(project);
  mkdirSync(join(project, FACTORY_FOLDER), { recursive: true });
  writeFileSync(join(project, FACTORY_FOLDER, COMPANY_FILE), "{}");
  let merged = 7;
  let counted = 0;
  let told = 0;
  const served = servedUpdates({
    project,
    restartRunning: () => Promise.resolve(),
    install: () => Promise.resolve(),
    newKobble: () => false,
    unreleased: () => {
      counted += 1;
      return Promise.resolve(merged);
    },
    releases: {
      current: "0.15.39",
      tags: () => Promise.resolve([]),
      offline: () => [],
      online: () => Promise.resolve(null),
    },
    onChange: () => {
      told += 1;
    },
    git: () => Promise.resolve({ ok: false, log: [] }),
    everyMs: 3_600_000,
  });
  const url = new URL("http://localhost/");
  const read = async () =>
    (
      (await served.routes["GET /api/updates"]?.({}, url)) as {
        release: { unreleased: number };
      }
    ).release.unreleased;
  assert.equal(await read(), 0);
  served.start();
  assert.equal(await settled(read, 7), 7);
  assert.ok(told > 0);
  // Another look finds one more merged.
  merged = 8;
  await served.routes["POST /api/updates/look"]?.({}, url);
  assert.equal(await settled(read, 8), 8);
  assert.ok(counted >= 2);
  served.close();
});
