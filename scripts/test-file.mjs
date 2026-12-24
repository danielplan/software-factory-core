// `npm run test:file -- <file>…`: the named test files, with the flags of the
// full run (package.json's `test`). Node's runner searches every folder when
// it gets no file, throwaway project copies in a factory's scratch folder
// too, so this refuses to run without one, and a pattern never reaches into
// a scratch folder it did not name itself.

import { spawnSync } from "node:child_process";
import { globSync, readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";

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

let files = 0;
const args = process.argv.slice(2).flatMap((arg) => {
  if (arg.startsWith("-")) return [arg];
  const found = globSync(arg, { exclude: ["**/node_modules/**"] })
    .map((match) => resolve(match))
    .filter((match) => statSync(match).isFile());
  // Not a file: a flag's value, or a mistake the runner names.
  if (found.length === 0) return [arg];
  const kept = found.filter((match) => !reachedByWildcard(match, arg));
  files += kept.length;
  return kept;
});

if (files === 0) {
  process.stderr.write(
    "Name the test file to run, from the repository's top folder: npm run test:file -- packages/core/test/some.test.ts\n",
  );
  process.exit(1);
}

const { scripts } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
// The full run's command, without `node` and its own list of files.
const flags = scripts.test
  .replace(/ "[^"]*"$/, "")
  .split(" ")
  .slice(1);
const run = spawnSync(process.execPath, [...flags, ...args], {
  stdio: "inherit",
});
process.exit(run.status ?? 1);
