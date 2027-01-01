import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  closeLog,
  logFolderIn,
  openLog,
  readLog,
} from "@software-factory/core";

import {
  readRuns,
  runsFileIn,
} from "../src/extensions/factory/builder/build-runs.ts";
import { closeRunsCutOff } from "../src/extensions/factory/builder/close-cut.ts";
import { endedUnknown, startLife, endLife } from "../src/log/life.ts";
import { aProject, startKobble } from "./log-process.ts";

// Kobble killed for good in the middle of a build: the next start says that
// it ended without a reason, and which cards it cut off.

test(
  "kill -9 in the middle of a build",
  { skip: process.platform === "win32" },
  async (t) => {
    const home = mkdtempSync(join(tmpdir(), "killed-"));
    const project = aProject();
    const first = await startKobble(home, project);
    const [run] = readdirSync(join(logFolderIn(home), "alive"));
    assert.ok(run);
    // The build it was in the middle of, as the builder keeps it.
    const copies = join(home, "copies");
    mkdirSync(copies);
    writeFileSync(
      runsFileIn(copies),
      JSON.stringify({
        runs: [
          {
            card: 12,
            kobble: run,
            started: new Date().toISOString(),
            ended: null,
            steps: [
              {
                step: "implement",
                outcome: "now",
                at: new Date().toISOString(),
                note: null,
              },
            ],
          },
          {
            card: 13,
            kobble: run,
            started: new Date().toISOString(),
            ended: null,
            steps: [
              {
                step: "implement",
                outcome: "stopped",
                reason: "owner-paused",
                at: new Date().toISOString(),
                note: null,
              },
            ],
          },
        ],
      }),
    );
    process.kill(first.worker(), "SIGKILL");
    await first.ended;

    openLog({ home });
    t.after(() => {
      endLife("kobble.stopped", "The test is done");
      closeLog();
    });
    startLife(home, "The next start");
    assert.match(endedUnknown() ?? "", /SIGKILL/);
    closeRunsCutOff(project, copies, new Date(), home);

    const [cut, paused] = readRuns(runsFileIn(copies));
    // The process watching it saw the kill.
    assert.equal(cut?.cutOff?.cause, "crashed");
    assert.equal(cut.steps[0]?.outcome, "stopped");
    assert.equal(cut.steps[0].reason, "interrupted");
    // Paused by the owner: it waits for them, not cut off.
    assert.equal(paused?.ended, null);
    const lines = readLog(home);
    const says = lines.map((line) => `${line.what}: ${line.why}`).join("\n");
    assert.match(says, /kobble\.crashed: Kobble crashed: .*SIGKILL/);
    assert.match(
      says,
      /kobble\.ended-unknown: Kobble ended without saying why/,
    );
    const cutLines = lines.filter((line) => line.what === "card.cut-off");
    assert.deepEqual(
      cutLines.map((line) => [line.card, line.step]),
      [[12, "implement"]],
    );
  },
);
