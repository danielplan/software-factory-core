// `npm run test:file -- <file>…`: the named test files, with
// the limits and setup of the full run (test-flags.mjs). Node's runner
// searches every folder when it gets no file, throwaway project copies in a
// factory's scratch folder too, so this refuses to run without one, and a
// pattern never reaches into a scratch folder it did not name itself. A test in
// a folder installed apart (a lockfile of its own: a kit's starter) needs that
// folder's own packages and runner: it is left out, and named.

import { spawn } from "node:child_process";
import { existsSync, globSync, statSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

import { coreSlots } from "../packages/core/src/products/cores.ts";
import { TEST_FLAGS } from "./test-flags.mjs";
import { sayHeldBack } from "./test-held-back.ts";
import { testVerdict } from "./test-verdict.ts";

const LEFT_OUT = [
  `${sep}factory${sep}scratch${sep}`,
  `${sep}node_modules${sep}`,
];

// Whether a match lies in a left-out folder that the pattern's own words,
// up to its first wildcard, did not name.
function reachedByWildcard(match, pattern) {
  const words = pattern.split("/");
  const first = words.findIndex((word) => /[*?[{]/.test(word));
  if (first === -1) return false;
  const named = resolve(words.slice(0, first).join("/") || ".") + sep;
  return LEFT_OUT.some((folder) => {
    const at = match.lastIndexOf(folder);
    return at !== -1 && at + folder.length > named.length;
  });
}

const root = resolve(import.meta.dirname, "..");

function installedApart(file) {
  for (let at = dirname(file); at.startsWith(root + sep); at = dirname(at))
    if (existsSync(join(at, "package-lock.json"))) return true;
  return false;
}

let files = 0;
const apart = [];
const args = process.argv.slice(2).flatMap((arg) => {
  if (arg.startsWith("-")) return [arg];
  const found = globSync(arg, { exclude: ["**/node_modules/**"] })
    .map((match) => resolve(match))
    .filter((match) => statSync(match).isFile());
  // Not a file: a flag's value, or a mistake the runner names.
  if (found.length === 0) return [arg];
  const reached = found.filter((match) => !reachedByWildcard(match, arg));
  apart.push(...reached.filter(installedApart));
  const kept = reached.filter((match) => !installedApart(match));
  files += kept.length;
  return kept;
});

if (apart.length > 0)
  process.stderr.write(
    `Left out, as their folder is installed apart (run them there):\n${apart.map((file) => `  ${file}\n`).join("")}`,
  );

if (files === 0) {
  // A file left out was named: nothing to add to that.
  if (apart.length === 0)
    process.stderr.write(
      "Name the test file to run, from the repository's top folder: npm run test:file -- packages/core/test/some.test.ts\n",
    );
  process.exit(1);
}

// One file runs in this run's own process; several each in one of their own,
// as in the full run, so they do not meet each other.
const isolation =
  files === 1
    ? ["--test-isolation=none"]
    : [`--test-concurrency=${String(coreSlots())}`];
const verdict = testVerdict(args);
// One file takes no turn, so it waits for nobody.
const heldBack = files > 1 ? sayHeldBack() : () => undefined;
const run = spawn(
  process.execPath,
  [...TEST_FLAGS, ...verdict.flags, ...isolation, "--test", ...args],
  {
    stdio: "inherit",
    env: verdict.env,
  },
);
run.on("close", (status) => {
  heldBack();
  verdict.end(status);
});
