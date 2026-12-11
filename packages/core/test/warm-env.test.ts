import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { test } from "node:test";

import { WarmClaude } from "../src/index.ts";

// Claude Code is started with the settings a run gives (the working copy's
// place, for the builder's own test runs), and started again when they
// change.

function pretendClaude() {
  const envs: (Record<string, string> | undefined)[] = [];
  const start = (
    _executable: string,
    _args: string[],
    _cwd: string,
    env?: Record<string, string>,
  ) => {
    envs.push(env);
    const [stdin, stdout] = [new PassThrough(), new PassThrough()];
    const child = Object.assign(new EventEmitter(), {
      stdin,
      stdout,
      stderr: null,
      kill: () => child.emit("close", null),
    });
    stdin.on("data", () => {
      stdout.write(`${JSON.stringify({ type: "result", result: "Done." })}\n`);
    });
    return child;
  };
  return { envs, start };
}

const run = {
  cwd: "/work/build-2",
  prompt: "Build it.",
  readOnly: false,
  onActivity: () => {},
};

test("Claude Code gets the run's settings, and starts again when they change", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  const env = { FACTORY_COPY_NUMBER: "2", FACTORY_PORT: "20100" };
  await warm.run({ ...run, env, session: { id: "s", resume: false } });
  await warm.run({ ...run, env, session: { id: "s", resume: true } });
  assert.deepEqual(pretend.envs, [env]);
  const moved = { ...env, FACTORY_PORT: "20200" };
  await warm.run({ ...run, env: moved, session: { id: "s", resume: true } });
  assert.deepEqual(pretend.envs, [env, moved]);
  warm.stop();
});
