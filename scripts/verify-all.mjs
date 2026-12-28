// `npm run verify:all`: every check of Kobble, its parts side by side (the
// core's runner), all to the end, each with its own output. Kobble's own
// product.json names this one command: the released factory that builds
// Kobble cannot read a list of parts yet.

import { spawn } from "node:child_process";

import { runParts } from "../packages/core/src/products/verify-parts.ts";
import { runBehind } from "../packages/core/src/run-behind.ts";

// Every part gives way to the person at the computer.
runBehind(process.pid);

// The first part ready starts first: the tests as soon as the page is built.
const PARTS = [
  { name: "build", command: "npm run build -w @software-factory/dashboard" },
  { name: "tests", command: "npm run test:coverage", after: "build" },
  { name: "lint", command: "npm run lint" },
  { name: "types", command: "npm run typecheck" },
  { name: "format", command: "npm run format:check" },
  { name: "deadcode", command: "npm run deadcode" },
  { name: "duplicates", command: "npm run duplicates" },
  { name: "server borders", command: "npm run check:borders:server" },
  { name: "dashboard borders", command: "npm run check:borders:dashboard" },
  { name: "records", command: "npm run check:records" },
  // The installed release, as in the commit hook: the pages follow the layout of
  // the release that builds Kobble, not the one still being written.
  { name: "docs", command: "npm run check:docs" },
  { name: "docs follow", command: "npm run check:docs-follow" },
];

const run = (part) =>
  new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(part.command, {
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    const collect = (chunk) => {
      output += chunk.toString();
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    const done = (ok) => {
      const took = Math.round((Date.now() - started) / 1000);
      process.stdout.write(`${ok ? "✓" : "✘"} ${part.name} (${took} s)\n`);
      resolve({ name: part.name, ok, output });
    };
    child.on("error", (error) => {
      output += `\n${error.message}`;
      done(false);
    });
    child.on("close", (code) => done(code === 0));
  });

// Two at once, so one part beside the tests: they start programs of their own
// and wait on time limits, and did not hold them with three others beside them.
// The tests are the longest part, so the rest still ends before they do.
const failed = (await runParts(PARTS, run, 2)).filter((part) => !part.ok);
for (const part of failed) {
  // The released factory lets a whole check pass when the tests it names as
  // failed pass alone. With another part red too, the tests' lines are
  // marked so it takes none for a failed test, and the check stays red.
  const marked =
    part.name === "tests" && failed.length > 1
      ? part.output.replace(/^/gm, "[tests] ")
      : part.output;
  process.stdout.write(`\n--- ${part.name} failed ---\n${marked}\n`);
}
if (failed.length > 0) {
  process.stdout.write(
    `\nFailed: ${failed.map((part) => part.name).join(", ")}\n`,
  );
  process.exitCode = 1;
}
