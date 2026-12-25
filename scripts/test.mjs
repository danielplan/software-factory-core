// `npm test` and `npm run test:coverage` (`--coverage`): every test file,
// side by side, each in a process of its own. At most four at once, and never
// more than half the computer's cores: other cards are built beside a run,
// and many tests start programs of their own.

import { spawnSync } from "node:child_process";
import { availableParallelism } from "node:os";

import { TEST_FLAGS } from "./test-flags.mjs";
import { keepTempOutsideFactories } from "./test-temp.ts";

const COVERAGE = [
  "--experimental-test-coverage",
  "--test-coverage-include=packages/*/src/**",
  "--test-coverage-lines=90",
  "--test-coverage-branches=85",
  "--test-coverage-functions=90",
];

const args = process.argv.slice(2);
const atOnce = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));
// Once for the whole run, not in each test file's process: the line is said once.
keepTempOutsideFactories();
const run = spawnSync(
  process.execPath,
  [
    ...TEST_FLAGS,
    `--test-concurrency=${String(atOnce)}`,
    ...(args.includes("--coverage") ? COVERAGE : []),
    "--test",
    ...args.filter((arg) => arg !== "--coverage"),
    "packages/*/test/**/*.test.ts",
  ],
  { stdio: "inherit" },
);
process.exit(run.status ?? 1);
