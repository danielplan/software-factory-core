// `npm run lint`: ESLint over everything. It holds the types of the whole
// project in memory, about 4 GB on one thread and 7 on two, so the runs of
// several cards take turns when memory is short: on 28 December 2026 three at
// once filled a computer with 32 GB, and everything Kobble was building was
// cut off. With 32 GB two run at once, with 16 one.

import { spawnSync } from "node:child_process";
import { freemem, totalmem } from "node:os";
import { dirname, join } from "node:path";

import { coresFolder, takeCore } from "../packages/core/src/products/cores.ts";
import { runBehind } from "../packages/core/src/run-behind.ts";

const GB = 2 ** 30;
// What one run needs, and what stays for the tests, builds and type checks
// beside it and for the person at the computer.
const EACH = 4 * GB;
const KEPT = 20 * GB;

runBehind(process.pid);
const said = setTimeout(() => {
  console.log(
    "Waiting for another lint on this computer to end, for its memory.",
  );
}, 2_000);
const giveBack = await takeCore(join(dirname(coresFolder()), "lint"), {
  slots: Math.max(1, Math.round((totalmem() - KEPT) / EACH) - 1),
  // Beside another, only when it fits in what is free now.
  free: () => freemem() - EACH,
  pollMs: 500,
});
clearTimeout(said);
process.on("exit", giveBack);
const run = spawnSync(
  "eslint",
  ["--max-warnings", "0", "packages", "*.mjs", ...process.argv.slice(2)],
  { stdio: "inherit", shell: process.platform === "win32" },
);
process.exit(run.status ?? 1);
