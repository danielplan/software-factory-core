// `npm run lint`: ESLint over everything. It holds the types of the whole
// project in memory, about 4 GB on one thread and 7 on two, so the runs of
// several cards take turns when memory is short: on 28 December 2026 three at
// once filled a computer with 32 GB, and everything Kobble was building was
// cut off. With 32 GB two run at once, with 16 one. The lint of a card being
// merged gets the next turn (KOBBLE_GOES_FIRST).

import { spawnSync } from "node:child_process";
import { totalmem } from "node:os";
import { dirname, join } from "node:path";

import {
  coresFolder,
  firstGoing,
  GOES_FIRST,
  holdFirst,
  takeCore,
} from "../packages/core/src/products/cores.ts";
import { availableMemory } from "../packages/core/src/products/free-memory.ts";
import { whyUnfinished } from "../packages/core/src/how-it-ended.ts";
import { runBehind } from "../packages/core/src/run-behind.ts";

const GB = 2 ** 30;
// What one run needs, and what stays for the tests, builds and type checks
// beside it and for the person at the computer.
const EACH = 4 * GB;
const KEPT = 20 * GB;

runBehind(process.pid);
const turns = join(dirname(coresFolder()), "lint");
// A run that goes first holds its mark while it waits, so no other lint
// takes the turn that comes free next.
const first = process.env[GOES_FIRST] === "1";
const waited = first ? holdFirst(turns) : undefined;
const said = setTimeout(() => {
  console.log(
    !first && firstGoing(turns)
      ? "Waiting: the lint of a card being merged gets the next turn."
      : "Waiting for another lint on this computer to end, for its memory.",
  );
}, 2_000);
const giveBack = await takeCore(turns, {
  slots: Math.max(1, Math.round((totalmem() - KEPT) / EACH) - 1),
  // Beside another, only when it fits in what is free now.
  free: () => availableMemory() - EACH,
  pollMs: 500,
  first,
  share: 0,
});
waited?.();
clearTimeout(said);
process.on("exit", giveBack);
const run = spawnSync(
  "eslint",
  ["--max-warnings", "0", "packages", "*.mjs", ...process.argv.slice(2)],
  { stdio: "inherit", shell: process.platform === "win32" },
);
// Without findings, the last line says what ended it (ESLint's own end is 0,
// or 1 with findings).
const why = whyUnfinished("Lint", {
  code: run.status,
  signal: run.signal,
  error: run.error,
});
if (why) console.log(why);
else if (run.status > 1)
  console.log(
    `Lint did not end as usual: ESLint ended with code ${run.status}, not with findings.`,
  );
process.exitCode = run.status ?? 1;
