import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { alive, until } from "./waiting.ts";

import { realCli } from "../src/github-cli.ts";

// `gh webhook forward` starts a process of its own to forward the events.
// Stopping the relay ends that one too, so no relay is left forwarding.

// A stand-in gh that starts a helper like the real one, and tells its pid.
function fakeGh(stubborn: boolean): { gh: string; helper: () => number } {
  const folder = mkdtempSync(join(tmpdir(), "gh-"));
  const pidFile = join(folder, "helper.pid");
  const helper = join(folder, "helper.mjs");
  writeFileSync(
    helper,
    `import { writeFileSync } from "node:fs";
${stubborn ? 'process.on("SIGINT", () => {});' : ""}
writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));
setInterval(() => {}, 1000);
`,
  );
  const gh = join(folder, "gh");
  // The program is a shell script, as `gh` is found on PATH by its name.
  writeFileSync(
    gh,
    `#!/bin/sh
exec ${JSON.stringify(process.execPath)} ${JSON.stringify(join(folder, "gh.mjs"))}
`,
  );
  writeFileSync(
    join(folder, "gh.mjs"),
    `import { spawn } from "node:child_process";
spawn(process.execPath, [${JSON.stringify(helper)}], { stdio: "ignore" });
setInterval(() => {}, 1000);
`,
  );
  chmodSync(gh, 0o755);
  return { gh, helper: () => Number(readFileSync(pidFile, "utf8")) };
}

// The second takes the 3 seconds' grace before the group is killed.
for (const stubborn of [false, true])
  test(
    `stopping the relay ends what it started too${stubborn ? ", even one that ignores the request" : ""}`,
    { skip: process.platform === "win32" },
    async () => {
      const { gh, helper } = fakeGh(stubborn);
      const running = realCli(60_000, gh).start(["webhook", "forward"], () => {
        // Nothing to say.
      });
      await until(() => {
        try {
          return alive(helper());
        } catch {
          return false;
        }
      });
      const pid = helper();
      running.stop?.();
      assert.equal(typeof (await running.done), "number");
      await until(() => !alive(pid));
    },
  );
