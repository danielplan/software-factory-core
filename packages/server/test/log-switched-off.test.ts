import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir, uptime } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";

import {
  closeLog,
  logEvent,
  logFolderIn,
  openLog,
  readLog,
} from "@software-factory/core";

import { endedUnknown, endLife, endOf, startLife } from "../src/log/life.ts";

// A start that finds a Kobble that did not end by itself tells a computer
// that was switched off apart from an end nothing explains.

// Before the computer last started, in whole seconds as a file keeps them.
const beforeTheComputer = () =>
  new Date((Math.floor(Date.now() / 1000 - uptime()) - 3600) * 1000);

// A home with the log open, and what a Kobble whose process is gone left.
function left(t: TestContext, alive: Date) {
  const home = mkdtempSync(join(tmpdir(), "switched-off-"));
  const folder = join(logFolderIn(home), "alive");
  mkdirSync(folder, { recursive: true });
  // No process has this id.
  writeFileSync(join(folder, "gone"), "999999999");
  utimesSync(join(folder, "gone"), alive, alive);
  openLog({ home });
  t.after(() => {
    endLife("kobble.stopped", "The test is done");
    closeLog();
  });
  return { home, folder };
}

test("a computer that started since Kobble's last sign of life is no error", (t) => {
  const alive = beforeTheComputer();
  const { home } = left(t, alive);
  startLife(home, "The next start");

  assert.equal(endedUnknown(), null);
  const noted = readLog(home, { run: "gone" });
  assert.deepEqual(
    noted.map((line) => [line.what, line.seen]),
    [["kobble.switched-off", alive.toISOString()]],
  );
  assert.deepEqual(endOf(home, "gone", ""), {
    at: alive.toISOString(),
    cause: "switched-off",
    why: "The computer was switched off or restarted",
  });
});

test("an end on a computer that stayed on is still told, with what is known", (t) => {
  const { home } = left(t, new Date());
  startLife(home, "The next start");

  assert.equal(endedUnknown(), "the computer has not started again since");
  assert.equal(endOf(home, "gone", "").cause, "unknown");
});

test("a crash the watching process saw stays a crash after a restart", (t) => {
  const { home } = left(t, beforeTheComputer());
  logEvent({ what: "kobble.crashed", why: "Kobble crashed: exit 1" }, "gone");
  startLife(home, "The next start");

  assert.equal(endedUnknown(), "Kobble crashed: exit 1");
  assert.equal(endOf(home, "gone", "").cause, "crashed");
});

test("a running Kobble touches its file every minute", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { home, folder } = left(t, new Date());
  startLife(home, "A start");
  const [own = "none"] = readdirSync(folder);
  const file = join(folder, own);
  utimesSync(file, new Date(0), new Date(0));

  t.mock.timers.tick(60_000);

  assert.ok(statSync(file).mtimeMs > 0);
});
