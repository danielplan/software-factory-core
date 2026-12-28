// software-factory verify --near [test…]: what a card's builder runs while
// building. The test files near what the branch changed (core:
// near-tests.ts), or the ones named, through each product's `testFile`
// command; the types of the products changed; and lint and format of the
// changed files alone, as a whole project's lint takes minutes. All tests run
// right after the build, so this runs no more (decision 1163).

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import {
  findFactory,
  findProducts,
  nearTests,
  type Product,
  type Tree,
} from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { changedSinceMain } from "./pages-named.ts";
import type { Shell } from "./verify-command.ts";

type Out = (line: string) => void;
type Run = { command: string; cwd: string };

const TYPES_SCRIPTS = ["typecheck", "type-check", "types", "check:types"];
const TYPES_PART = /^(?:types?|type[ -]?check)$/i;
const LINT_PART = /^lint$/i;
// A click-through drives the app in a browser: no import says which it tests.
const CLICK_THROUGH = /(?:^|\/)e2e\//;

export function verifyNear(
  from: string,
  named: string[],
  out: Out,
  shell: Shell,
): number {
  const factory = findFactory(resolve(from));
  if (!factory) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  const project = dirname(factory);
  const changed = changedSinceMain(project);
  const tests = named.length
    ? named.map((file) => inProject(project, resolve(from, file)))
    : nearTests(treeOf(project), changed).filter(
        (file) => !CLICK_THROUGH.test(file),
      );
  const { products } = findProducts(factory);
  const { runs, unrun } = testRuns(project, products, tests);
  const checks = typesAndLint(project, products, changed);
  if (tests.length === 0)
    out(
      "No test imports what changed: name the ones to run, software-factory verify --near <test file>.",
    );
  if (unrun.length > 0)
    out(
      [
        "No product's testFile command runs these, so run them yourself:",
        ...unrun.map((file) => "  " + file),
      ].join("\n"),
    );
  const failed = [...runs, ...checks].filter(({ command, cwd }) => {
    out(`▶ ${command}`);
    return !shell(command, cwd);
  });
  if (failed.length === 0) {
    out(
      `Near the change: ${String(tests.length - unrun.length)} test file(s), with types, lint and format. All tests run after the build.`,
    );
    return 0;
  }
  out("\nThese checks failed:");
  for (const { command, cwd } of failed)
    out(`  ✗ ${command} (in ${relative(project, cwd) || "."})`);
  return 1;
}

const inProject = (project: string, file: string) =>
  relative(project, file).split(sep).join("/");

function treeOf(project: string): Tree {
  const files = execFileSync(
    GIT,
    [
      "-C",
      project,
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\0")
    .filter(Boolean)
    .filter((file) => existsSync(join(project, file)));
  return { files, read: (file) => readFileSync(join(project, file), "utf8") };
}

// Each product's tests in one command: its `testFile` with them in place of
// `{file}`, else its package's `test` script with them after it. The test's
// own product first, then one that also checks it.
function testRuns(
  project: string,
  products: Product[],
  tests: string[],
): { runs: Run[]; unrun: string[] } {
  const able = products.flatMap((product) => {
    const run = testCommand(project, product);
    return run ? [{ product, ...run }] : [];
  });
  const holds = (folder: string, file: string) => {
    const within = relative(folder, join(project, file));
    return !within.startsWith("..") && !within.startsWith(sep);
  };
  const mine = new Map<(typeof able)[number], string[]>();
  const unrun: string[] = [];
  for (const test of tests) {
    const owner =
      able.find((one) => holds(one.product.folder, test)) ??
      able.find((one) =>
        (one.product.alsoChecks ?? []).some((f) =>
          holds(resolve(project, f), test),
        ),
      );
    if (!owner) unrun.push(test);
    else mine.set(owner, [...(mine.get(owner) ?? []), test]);
  }
  const runs = [...mine].map(([{ command, cwd }, files]) => ({
    command: command.replace(
      "{file}",
      files.map((file) => `"${join(project, file)}"`).join(" "),
    ),
    cwd,
  }));
  return { runs, unrun };
}

function testCommand(project: string, product: Product): Run | null {
  const { testFile } = product.commands;
  if (testFile) return { command: testFile, cwd: product.folder };
  const script = scriptUp(project, product.folder, ["test"]);
  if (!script) return null;
  // The runner itself when it is known: files after a script of several
  // commands, or of the project's own, may start every test.
  const text = textOf(script.cwd, "test");
  const runner = [
    { says: /\bvitest\b/, command: "npx --no-install vitest run {file}" },
    { says: /\bjest\b/, command: "npx --no-install jest --runInBand {file}" },
  ].find(({ says }) => says.test(text) && /[&|;]/.test(text));
  return { ...script, command: runner?.command ?? "npm test -- {file}" };
}

// The types, lint and format of each product with a changed file.
function typesAndLint(
  project: string,
  products: Product[],
  changed: string[],
): Run[] {
  const files = changed.map((file) => join(project, file));
  const under = (folder: string) =>
    files.filter((file) => file.startsWith(`${folder}${sep}`));
  const runs = products.flatMap((product) => {
    const folders = [
      product.folder,
      ...(product.alsoChecks ?? []).map((f) => resolve(project, f)),
    ];
    const touched = folders.some(
      (folder) => under(folder).length > 0 || files.includes(folder),
    );
    if (!touched) return [];
    const own = folders.flatMap(under).filter((file) => existsSync(file));
    return checksOf(project, product, [...new Set(own)]);
  });
  return [
    ...new Map(runs.map((run) => [`${run.cwd}\n${run.command}`, run])).values(),
  ];
}

// The product's `verify` parts so named, else its package's scripts; lint and
// format of the changed files alone where that is known how.
function checksOf(project: string, product: Product, files: string[]): Run[] {
  const { verify } = product.commands;
  const parts = Array.isArray(verify) ? verify : [];
  const named = (name: RegExp, scripts: string[]): Run[] => {
    const own = parts.filter((part) => name.test(part.name));
    if (own.length > 0)
      return own.map(({ command }) => ({ command, cwd: product.folder }));
    const script = scriptUp(project, product.folder, scripts);
    return script ? [script] : [];
  };
  return [
    ...named(TYPES_PART, TYPES_SCRIPTS),
    ...(lintOf(project, product.folder, files) ?? named(LINT_PART, ["lint"])),
    ...formatOf(project, product.folder, files),
  ];
}

const quoted = (files: string[]) => files.map((file) => `"${file}"`).join(" ");

// Lint of these files alone: the package's `lint:files` script with them
// after it, or the ESLint its `lint` script runs, with the warnings that one
// allows. Null for another linter, or an ESLint before 9 (it takes no word on
// files its settings leave out): then the whole product is linted.
function lintOf(
  project: string,
  folder: string,
  files: string[],
): Run[] | null {
  const own = scriptUp(project, folder, ["lint:files"]);
  if (own)
    return files.length === 0
      ? []
      : [{ ...own, command: `${own.command} -- ${quoted(files)}` }];
  const lint = scriptUp(project, folder, ["lint"]);
  const text = lint ? textOf(lint.cwd, "lint") : "";
  const eslint = /(?:^|[\s&;])eslint(?=\s|$)[^&|;]*/.exec(text)?.[0];
  if (!lint || !eslint || majorOf(project, lint.cwd, "eslint") < 9) return null;
  if (files.length === 0) return [];
  const allowed = /--max-warnings[= ]\d+/.exec(eslint)?.[0];
  const flags = ["--no-warn-ignored", ...(allowed ? [allowed] : [])].join(" ");
  return [
    {
      command: `npx --no-install eslint ${flags} ${quoted(files)}`,
      cwd: lint.cwd,
    },
  ];
}

// Prettier on these files alone, where the package checks its format with it.
function formatOf(project: string, folder: string, files: string[]): Run[] {
  const names = ["format:check", "check:format", "prettier:check"];
  const found = foldersUp(project, folder)
    .flatMap((cwd) => names.map((name) => ({ cwd, text: textOf(cwd, name) })))
    .find(({ text }) => text !== "");
  if (!found || files.length === 0) return [];
  if (!/(?:^|[\s&;])prettier\s/.test(found.text)) return [];
  return [
    {
      command: `npx --no-install prettier --check --ignore-unknown ${quoted(files)}`,
      cwd: found.cwd,
    },
  ];
}

// The main version of a package as installed for the folder; 0 when it is
// not there.
function majorOf(project: string, folder: string, name: string): number {
  for (const at of foldersUp(project, folder)) {
    const file = join(at, "node_modules", name, "package.json");
    if (!existsSync(file)) continue;
    const { version } = JSON.parse(readFileSync(file, "utf8")) as {
      version?: string;
    };
    return Number.parseInt(version ?? "", 10) || 0;
  }
  return 0;
}

// `npm run <script>` in the nearest folder, up to the project's top, whose
// package.json has one of the scripts.
function scriptUp(
  project: string,
  folder: string,
  names: string[],
): Run | null {
  for (const at of foldersUp(project, folder)) {
    const found = names.find((name) => scriptsIn(at).includes(name));
    if (found) return { command: `npm run ${found}`, cwd: at };
  }
  return null;
}

function foldersUp(project: string, folder: string): string[] {
  const all = [folder];
  let at = folder;
  while (at !== project && at.startsWith(project)) {
    at = dirname(at);
    all.push(at);
  }
  return all;
}

const scriptsIn = (folder: string) => Object.keys(scriptsOf(folder));

const textOf = (folder: string, name: string) => scriptsOf(folder)[name] ?? "";

function scriptsOf(folder: string): Record<string, string> {
  try {
    const json = JSON.parse(
      readFileSync(join(folder, "package.json"), "utf8"),
    ) as { scripts?: Record<string, string> };
    return json.scripts ?? {};
  } catch {
    return {};
  }
}
