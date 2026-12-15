import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { alive, until } from "./waiting.ts";

import { listPrograms } from "../src/processes.ts";

// The first process stays the only supervisor: a worker that asks to be
// started again ends, and the next one takes its place, however many times.

const SUPERVISOR = new URL("../src/supervisor.ts", import.meta.url).href;
const NODE = [
  "--experimental-strip-types",
  "--disable-warning=ExperimentalWarning",
];

// A supervisor over a worker that restarts `restarts` times, then stays
// (or ends with `code` when it does not ask to restart).
function supervisorOf(restarts: number, code?: number) {
  const folder = mkdtempSync(join(tmpdir(), "supervisor-"));
  const log = join(folder, "pids");
  writeFileSync(log, "");
  writeFileSync(
    join(folder, "worker.mjs"),
    `import { appendFileSync } from "node:fs";
const n = Number(process.env.GEN ?? 0);
appendFileSync(${JSON.stringify(log)}, process.pid + "\\n");
if (${JSON.stringify(code ?? null)} !== null) process.exit(${String(code ?? 0)});
if (n < ${String(restarts)})
  process.send({ restart: true, env: { GEN: String(n + 1) } }, () => process.exit(0));
else setInterval(() => {}, 1000);
`,
  );
  writeFileSync(
    join(folder, "supervisor.mjs"),
    `import { supervise } from ${JSON.stringify(SUPERVISOR)};
supervise({ program: process.execPath, args: [${JSON.stringify(join(folder, "worker.mjs"))}] });
`,
  );
  const supervisor = spawn(
    process.execPath,
    [...NODE, join(folder, "supervisor.mjs")],
    { stdio: "ignore" },
  );
  const ended = new Promise<number | null>((resolve) =>
    supervisor.on("exit", (exit) => {
      resolve(exit);
    }),
  );
  const pids = () =>
    readFileSync(log, "utf8").split("\n").filter(Boolean).map(Number);
  return { supervisor, pids, ended };
}

test(
  "three restarts leave one supervisor and one worker",
  { skip: process.platform === "win32" },
  async () => {
    const { supervisor, pids, ended } = supervisorOf(3);
    await until(() => pids().length === 4);
    const [first, second, third, last] = pids() as [
      number,
      number,
      number,
      number,
    ];
    await until(() => ![first, second, third].some(alive));
    assert.ok(alive(last));
    const listed = (await listPrograms()).find((one) => one.pid === last);
    assert.equal(listed?.parent, supervisor.pid);
    // Stopping the supervisor stops the worker, and it ends.
    supervisor.kill("SIGTERM");
    assert.equal(await ended, 0);
    await until(() => !alive(last));
  },
);

test(
  "a worker that ends without asking to restart ends the supervisor with its code",
  { skip: process.platform === "win32" },
  async () => {
    const { ended, pids } = supervisorOf(3, 7);
    assert.equal(await ended, 7);
    assert.equal(pids().length, 1);
  },
);
