#!/usr/bin/env node
// The `claude` of a demo's Kobble (CLAUDE_PATH, pretend.ts): the computer's
// own, except while a failure is pretended (`npm run demo:case`). Then it
// ends the way a real run that failed like that ends, so Kobble does what it
// would do, and nothing of it is Kobble's own pretend. Only a run (-p) fails:
// what else asks, such as whether `claude` is there, gets the real answer.

import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const file = process.env.KOBBLE_PRETEND;
if (file && existsSync(file) && process.argv.includes("-p")) {
  process.stderr.write(`${readFileSync(file, "utf8").trim()}\n`);
  process.exit(1);
}

const real = spawn(
  process.env.KOBBLE_REAL_CLAUDE ?? "claude",
  process.argv.slice(2),
  { stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => real.kill(signal));
real.on("error", (error) => {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
});
real.on("exit", (code) => process.exit(code ?? 1));
