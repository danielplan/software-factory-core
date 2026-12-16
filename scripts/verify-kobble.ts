// Kobble's own check, the `verify` command of its server (product.json): the
// type check, the lint and the tests, for what the change can reach.
//
// A package can reach the packages that import it, so a change to the core is
// checked in every package, one to the page in the page alone. A change that
// cannot be told that way (a file outside packages/ other than the docs and
// the factory's run files, a package's own package.json, no branch to compare
// with, nothing changed) is checked everywhere. The tests that read the whole
// repository (no-company) always run.
//
// `--again` runs only what failed in the run before (the product's recheck
// command); with nothing to run again it says "No tests found", and the
// factory runs the whole check instead.
//
//   node --experimental-strip-types scripts/verify-kobble.ts [--again]

import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const PACKAGES = join(ROOT, "packages");
// Reads the whole repository, so it runs whatever changed.
const ALWAYS = "packages/core/test/no-company.test.ts";
// The record of what failed, for `--again` (not in git: node_modules).
const RECORD = join(ROOT, "node_modules", ".cache", "verify-kobble.json");
const TEST_FLAGS = [
  "--experimental-strip-types",
  "--disable-warning=ExperimentalWarning",
  "--test-isolation=none",
  "--test-force-exit",
  "--test-timeout=120000",
  "--import",
  "./scripts/test-setup.mjs",
];

export type Plan = {
  // Everything is checked, and why when it could not be told narrower.
  all: boolean;
  why: string;
  // The packages (their folder names) the change can reach.
  packages: string[];
  // Test files of other packages that read a reached package's files by
  // their path, so they run without their whole package.
  readers: string[];
};

// What the packages hold of each other: which import which
// (`{ server: ["core", "kits", …] }`), and which test files read which
// package's files by a path (`{ dashboard: ["packages/kits/test/x.test.ts"] }`).
export type Graph = {
  imports: Record<string, string[]>;
  readers: Record<string, string[]>;
};

// How a file names another package: by its name, by a path up and across
// (`../../core/src/…`), or by the folders of a path (`"..", "..", "dashboard"`).
const REACHES =
  /["'](?:@software-factory\/([a-z-]+)|(?:\.\.\/)+([a-z-]+)\/(?:src|test|bin|rules|skills|template)\b)|"\.\.",\s*"\.\.",\s*"([a-z-]+)"/g;

export function graphOf(root: string = PACKAGES): Graph {
  const names = readdirSync(root).filter((name) =>
    statSync(join(root, name)).isDirectory(),
  );
  const imports: Record<string, string[]> = {};
  const readers: Record<string, string[]> = {};
  for (const name of names) {
    const used = new Set<string>();
    for (const file of sourceFiles(join(root, name))) {
      const text = readFileSync(file, "utf8");
      const inTests = file.includes(`${sep}test${sep}`);
      for (const match of text.matchAll(REACHES)) {
        const other = match[1] ?? match[2] ?? match[3] ?? "";
        if (other === name || !names.includes(other)) continue;
        if (match[3] !== undefined && inTests)
          (readers[other] ??= []).push(
            `packages/${name}/${relative(join(root, name), file).split(sep).join("/")}`,
          );
        else used.add(other);
      }
    }
    imports[name] = [...used].sort();
  }
  return { imports, readers };
}

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory())
      return ["node_modules", "dist", "coverage", ".git"].includes(entry.name)
        ? []
        : sourceFiles(path);
    return /\.(ts|tsx|mjs|js|json)$/.test(entry.name) ? [path] : [];
  });
}

// What the changed files (from the project's top) reach; null for no list
// of changes (no branch to compare with).
export function planFor(changed: string[] | null, graph: Graph): Plan {
  const everything = Object.keys(graph.imports);
  const all = (why: string): Plan => ({
    all: true,
    why,
    packages: everything,
    readers: [],
  });
  if (changed === null) return all("there is no branch to compare with");
  if (changed.length === 0) return all("nothing is changed");
  const changedPackages = new Set<string>();
  for (const file of changed) {
    const [top, name, ...rest] = file.split("/");
    if (top === "docs" || top === "factory") continue;
    if (top !== "packages" || name === undefined || rest.length === 0)
      return all(`${file} is outside the packages`);
    if (rest.join("/") === "package.json" || rest[0] === "tsconfig.json")
      return all(`${file} is a package's setup`);
    changedPackages.add(name);
  }
  // The packages that import a changed one, again and again.
  const reached = new Set(changedPackages);
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, used] of Object.entries(graph.imports))
      if (!reached.has(name) && used.some((one) => reached.has(one))) {
        reached.add(name);
        grew = true;
      }
  }
  const readers = [...changedPackages]
    .flatMap((name) => graph.readers[name] ?? [])
    .filter((file) => !reached.has(file.split("/")[1] ?? ""));
  return {
    all: false,
    why: "",
    packages: everything.filter((name) => reached.has(name)),
    readers: [...new Set(readers)],
  };
}

function git(...args: string[]): string | null {
  const done = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  return done.status === 0 ? done.stdout : null;
}

// The files the branch changed since it left main, committed or not; null
// when there is no main to compare with.
function changedFiles(): string[] | null {
  const base = ["origin/main", "main"]
    .map((name) => git("merge-base", "HEAD", name)?.trim())
    .find(Boolean);
  if (!base) return null;
  const files = [
    ...(git("diff", "--name-only", base)?.split("\n") ?? []),
    ...(git("ls-files", "--others", "--exclude-standard")?.split("\n") ?? []),
  ];
  return [...new Set(files.filter((file) => file.trim() !== ""))];
}

type Failed = { typecheck: boolean; lint: string[]; tests: string[] };
const NOTHING: Failed = { typecheck: false, lint: [], tests: [] };

function lastRecord(): Failed {
  try {
    return {
      ...NOTHING,
      ...(JSON.parse(readFileSync(RECORD, "utf8")) as Partial<Failed>),
    };
  } catch {
    return NOTHING;
  }
}

// Runs a command here, its output shown; true when it passed.
function step(name: string, command: string, args: string[]): boolean {
  console.log(`\n▶ ${name}: ${command} ${args.join(" ")}`);
  return spawnSync(command, args, { cwd: ROOT, stdio: "inherit" }).status === 0;
}

// The test files that failed, as the reporter tells (failed-tests.mjs).
function testsFailed(file: string): string[] {
  try {
    return readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "");
  } catch {
    return [];
  }
}

// The type check, of the page too when the change reaches it; true when red.
function typecheckRed(plan: Plan): boolean {
  const dashboard = plan.packages.includes("dashboard");
  const passed =
    step("type check", "npx", ["tsc", "--noEmit"]) &&
    (!dashboard ||
      step("type check, the page", "npx", [
        "tsc",
        "--noEmit",
        "-p",
        "packages/dashboard",
      ]));
  return !passed;
}

// The folders to lint again (`--again`), or the ones the change reaches.
function lintRed(plan: Plan, again: boolean, before: Failed): string[] {
  const linted = again
    ? before.lint
    : plan.packages.map((n) => `packages/${n}`);
  if (linted.length === 0) return [];
  const targets = plan.all && !again ? ["packages", "*.mjs"] : linted;
  const passed = step("lint", "npx", [
    "eslint",
    "--max-warnings",
    "0",
    ...targets,
  ]);
  return passed ? [] : linted;
}

// The test files to run: what failed (`--again`), everything, or what the
// change reaches, with the test that always runs.
function testFiles(plan: Plan, again: boolean, before: Failed): string[] {
  if (again) return before.tests;
  if (plan.all) return ["packages/*/test/**/*.test.ts"];
  return [
    ...plan.packages
      .filter((name) => existsSync(join(PACKAGES, name, "test")))
      .map((name) => `packages/${name}/test/**/*.test.ts`),
    ...plan.readers,
    ALWAYS,
  ];
}

// Runs the test files; the ones that failed, none when all passed.
function testsRed(files: string[]): string[] {
  if (files.length === 0) return [];
  const failed = join(ROOT, "node_modules", ".cache", "failed-tests.txt");
  mkdirSync(dirname(failed), { recursive: true });
  writeFileSync(failed, "");
  const passed = step("tests", "node", [
    ...TEST_FLAGS,
    "--test-reporter=spec",
    "--test-reporter-destination=stdout",
    "--test-reporter=./scripts/failed-tests.mjs",
    `--test-reporter-destination=${failed}`,
    "--test",
    ...files,
  ]);
  if (passed) return [];
  const named = testsFailed(failed).map((file) =>
    file.startsWith(ROOT) ? file.slice(ROOT.length + 1) : file,
  );
  // A run that failed without naming a file runs everything next time.
  return named.length === 0 ? files : named;
}

function main(again: boolean): number {
  const graph = graphOf();
  const before = again ? lastRecord() : NOTHING;
  if (
    again &&
    !before.typecheck &&
    before.lint.length === 0 &&
    before.tests.length === 0
  ) {
    console.log("No tests found: nothing failed in the run before.");
    return 1;
  }
  const plan = planFor(changedFiles(), graph);
  console.log(
    plan.all
      ? `Checking everything (${plan.why}).`
      : `Checking what the change reaches: ${plan.packages.join(", ")}.`,
  );
  const now: Failed = {
    typecheck: !again || before.typecheck ? typecheckRed(plan) : false,
    lint: lintRed(plan, again, before),
    tests: testsRed(testFiles(plan, again, before)),
  };

  mkdirSync(dirname(RECORD), { recursive: true });
  writeFileSync(RECORD, JSON.stringify(now));
  const red = now.typecheck || now.lint.length > 0 || now.tests.length > 0;
  console.log(red ? "\nSomething failed above." : "\nAll the checks passed.");
  return red ? 1 : 0;
}

if (import.meta.main) process.exit(main(process.argv.includes("--again")));
