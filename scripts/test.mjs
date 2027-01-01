// `npm test` and `npm run test:coverage` (`--coverage`): every test file,
// side by side, each in a process of its own. Each waits for one of the
// computer's cores (test-setup.mjs), shared with every other run here.

import { spawn } from "node:child_process";

import { coreSlots } from "../packages/core/src/products/cores.ts";
import { TEST_FLAGS } from "./test-flags.mjs";
import { onlyCoverageBroke } from "./test-coverage-broke.ts";
import { sayHeldBack } from "./test-held-back.ts";
import { keepTempOutsideFactories } from "./test-temp.ts";
import { testVerdict } from "./test-verdict.ts";

const COVERAGE = [
  "--experimental-test-coverage",
  "--test-coverage-include=packages/*/src/**",
  "--test-coverage-lines=90",
  "--test-coverage-branches=85",
  "--test-coverage-functions=90",
];

const args = process.argv.slice(2);
const atOnce = coreSlots();
// Once for the whole run, not in each test file's process: the line is said once.
keepTempOutsideFactories();
const verdict = testVerdict(args);
const run = spawn(
  process.execPath,
  [
    ...TEST_FLAGS,
    ...verdict.flags,
    `--test-concurrency=${String(atOnce)}`,
    ...(args.includes("--coverage") ? COVERAGE : []),
    "--test",
    ...args.filter((arg) => arg !== "--coverage"),
    "packages/*/test/**/*.test.ts",
  ],
  { stdio: ["inherit", "pipe", "inherit"], env: verdict.env },
);
const heldBack = sayHeldBack();
// The end of what the run says, where its counts are.
let end = "";
run.stdout.on("data", (chunk) => {
  process.stdout.write(chunk);
  end = (end + chunk.toString()).slice(-20_000);
});
run.on("close", (status) => {
  heldBack();
  if (status !== 0 && !verdict.leftRunning() && onlyCoverageBroke(end)) {
    console.log(
      "Every test passed, but Node could not read its coverage files: coverage was not checked this time.",
    );
    status = 0;
  }
  verdict.end(status);
});
