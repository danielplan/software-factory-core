// The tests near a change: those that import a changed file or name it by its
// path or the end of its path, and the changed tests themselves. `software-factory verify --near` runs these while a card
// is built; all tests come right after (decision 1163). Near, not everything
// a change can reach: by all it is built on, a change reaches most tests.
// Code the tests share (a stage, a browser helper) is not the behaviour a card
// changes: one test that uses it shows it still works, not every one (#1379).
//
// Imports are found by their words, not by a parser: a project's sources are
// TypeScript, TSX and plain JavaScript, and a word taken for an import that
// is none only runs a test more. A type-only import is left out: types are
// gone when the code runs, and the type check sees them.

import { posix } from "node:path";

import { endsNamed, filesAndFolders, pathsNamed } from "./named-paths.ts";

// The project's files, from its top folder, with "/" between folders.
export type Tree = {
  files: string[];
  read: (file: string) => string;
};

const CODE = /\.(?:[cm]?[jt]sx?)$/;
const SOURCE_KINDS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json"];
const TEST_NAME = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const IMPORT_WORDS = [
  /(?<![\w.])(?:import|export)(?!\s+type[\s{])[^'";]*?\bfrom\s*["']([^"'\n]+)["']/g,
  /(?<![\w.])import\s*\(\s*["']([^"'\n]+)["']/g,
  /(?<![\w.])import\s+["']([^"'\n]+)["']/g,
  /(?<![\w.])require\s*\(\s*["']([^"'\n]+)["']/g,
];
// An import's or an export's own path is no file named beside it.
const IMPORT_PATHS = /\b(?:from|import|require)[\s(]*["'][^"'\n]+["']/g;
// What a file passes on of others; a package's index does nothing else.
const PASSED_ON = /(?<![\w.])export\b[^'";]*?\bfrom\s*["'][^"'\n]+["'];?/g;
const LISTED = /^export\s*\{([^}]*)\}(?!\s*from\b)/gm;
const EXPORTED =
  /^export\s+(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|enum)\s+([\w$]+)/gm;

export const isTestFile = (file: string) => TEST_NAME.test(file);

// A test, or what only tests run: anything in a test folder. A `test` folder
// among the sources is a part of the product ("src/features/test/").
const TEST_FOLDER =
  /(?:^|\/)(?:__tests__|e2e)\/|^(?:(?!src\/)[^/]+\/)*(?:test|tests)\//;
export const isTestCode = (file: string) =>
  isTestFile(file) || TEST_FOLDER.test(file);

// The test files near the changed ones, sorted: the changed tests, those that
// name a changed file or the folder it is in, and those that import one, also through a file that passes it on when they
// use a name it exports. When no test imports one, those one import further away.
// For changed code the tests share, one test that uses it, unless one of those
// already does.
export function nearTests(tree: Tree, changed: string[]): string[] {
  const resolve = resolver(tree);
  const known = new Map<string, FileFacts>();
  const look = (file: string) => {
    let found = known.get(file);
    if (!found) {
      const text = CODE.test(file) ? tree.read(file) : "";
      found = factsOf(file, text, resolve);
      known.set(file, found);
    }
    return found;
  };
  // A deleted file cannot be read, and nothing that still resolves imports
  // it. An index file only passes on: a change to it says nothing about which
  // tests are near (the type check sees it).
  const present = new Set(tree.files);
  const live = changed.filter(
    (file) => present.has(file) && !look(file).passes,
  );
  const shared = live.filter((file) => isTestCode(file) && !isTestFile(file));
  const wanted = new Set(live.filter((file) => !shared.includes(file)));
  // What a file imports, and what those pass on whose names the test
  // mentions; a file that only passes on is left out itself.
  const used = (test: string, file: string): string[] =>
    look(file).imports.flatMap((to) => [
      ...(look(to).passes ? [] : [to]),
      ...behind(to, look).filter((one) =>
        mentions(look(test).text, look(one).names),
      ),
    ]);
  const tests = tree.files.filter(isTestFile);
  const there = filesAndFolders([...tree.files, ...changed]);
  const direct = new Set(
    changed.flatMap((file) => [file, posix.dirname(file)]),
  );
  const named = endsNamed(changed, tree.files);
  const own = tests.filter((test) => {
    if (wanted.has(test)) return true;
    const text = look(test).text.replace(IMPORT_PATHS, "");
    return (
      pathsNamed(test, text, there).some((path) => direct.has(path)) ||
      named(text)
    );
  });
  let near = tests.filter((test) =>
    used(test, test).some((file) => wanted.has(file)),
  );
  if (near.length === 0 && [...wanted].some((file) => CODE.test(file)))
    near = tests.filter((test) =>
      used(test, test).some((file) =>
        used(test, file).some((one) => wanted.has(one)),
      ),
    );
  const picked = new Set([...own, ...near]);
  // What a test imports, through further code the tests share too.
  const reached = (test: string) => {
    const seen = new Set([test]);
    for (const file of seen)
      if (file === test || isTestCode(file))
        for (const next of used(test, file)) seen.add(next);
    return seen;
  };
  oneUserEach(
    picked,
    shared,
    () => tests.map((test) => [test, reached(test)] as const),
    (test) => look(test).text.length,
  );
  return [...picked].sort((a, b) => a.localeCompare(b));
}

// Adds to `picked` one test for each shared file that none of them uses: the
// smallest, the likeliest to be quick.
function oneUserEach(
  picked: Set<string>,
  shared: string[],
  reaches: () => (readonly [string, Set<string>])[],
  size: (test: string) => number,
): void {
  if (shared.length === 0) return;
  const all = reaches();
  for (const file of shared) {
    const users = all.flatMap(([test, uses]) => (uses.has(file) ? [test] : []));
    if (users.some((test) => picked.has(test))) continue;
    const [first] = users.toSorted(
      (a, b) => size(a) - size(b) || a.localeCompare(b),
    );
    if (first !== undefined) picked.add(first);
  }
}

type FileFacts = {
  text: string;
  imports: string[];
  passedOn: string[];
  // It only passes on what others export.
  passes: boolean;
  // What it exports itself.
  names: string[];
};

function factsOf(file: string, text: string, resolve: Resolve): FileFacts {
  return {
    text,
    imports: importsOf(file, text, resolve),
    passedOn: importsOf(
      file,
      (text.match(PASSED_ON) ?? []).join("\n"),
      resolve,
    ),
    passes: onlyPassesOn(text),
    names: namesExported(text),
  };
}

// The names a file exports itself: declared so, or listed afterwards.
function namesExported(text: string): string[] {
  const listed = [...text.matchAll(LISTED)].flatMap((match) =>
    (match[1] ?? "")
      .split(",")
      .map((one) => one.trim().split(/\s+/).at(-1) ?? ""),
  );
  return [
    ...[...text.matchAll(EXPORTED)].map((match) => match[1] ?? ""),
    ...listed,
  ].filter((name) => name !== "" && name !== "default");
}

// What a file passes on of others, through further files too.
function behind(from: string, look: (file: string) => FileFacts): string[] {
  const seen = new Set([from]);
  for (const one of seen) for (const next of look(one).passedOn) seen.add(next);
  seen.delete(from);
  return [...seen];
}

const mentions = (text: string, names: string[]) =>
  names.some((name) => new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(text));

function onlyPassesOn(text: string): boolean {
  const rest = text
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "")
    .replace(PASSED_ON, "");
  return rest.trim() === "" && text.trim() !== "";
}

export type Resolve = (from: string, words: string) => string | undefined;

function importsOf(file: string, text: string, resolve: Resolve): string[] {
  const found = new Set<string>();
  for (const words of IMPORT_WORDS)
    for (const match of text.matchAll(words)) {
      const to = resolve(file, match[1] ?? "");
      if (to !== undefined && to !== file) found.add(to);
    }
  return [...found];
}

// How an import's words name a file of the project: a path from the file, a
// package of the project's workspaces, or a shortcut of its tsconfig.
export function resolver(tree: Tree): Resolve {
  const files = new Set(tree.files);
  const packages = packagesOf(tree);
  const shortcuts = shortcutsOf(tree);
  const asFile = (path: string): string | undefined => {
    if (files.has(path)) return path;
    const stem = path.replace(/\.[cm]?jsx?$/, "");
    const tried = [path, stem].flatMap((base) => [
      ...SOURCE_KINDS.map((kind) => `${base}${kind}`),
      ...SOURCE_KINDS.map((kind) => `${base}/index${kind}`),
    ]);
    return tried.find((one) => files.has(one));
  };
  return (from, words) => {
    const clean = words.split(/[?#]/)[0] ?? words;
    if (clean.startsWith("."))
      return asFile(posix.join(posix.dirname(from), clean));
    const own = packages.get(clean);
    if (own !== undefined) return asFile(own);
    for (const { folder, prefix, to } of shortcuts)
      if (from.startsWith(folder) && clean.startsWith(prefix))
        return asFile(posix.join(folder, to, clean.slice(prefix.length)));
    return undefined;
  };
}

// Each import name of a package of the project, and its file.
function packagesOf(tree: Tree): Map<string, string> {
  return new Map(
    tree.files
      .filter((file) => posix.basename(file) === "package.json")
      .flatMap((file) => namesOf(file, parsed(tree.read(file)))),
  );
}

// The import names one package.json gives: its own, and what it exports.
function namesOf(file: string, json: object): [string, string][] {
  const { name, main, exports } = json as {
    name?: unknown;
    main?: unknown;
    exports?: unknown;
  };
  if (typeof name !== "string") return [];
  const subs: [string, unknown][] = [
    [".", typeof main === "string" ? main : "index.js"],
  ];
  if (typeof exports === "string") subs.push([".", exports]);
  else if (typeof exports === "object" && exports !== null)
    for (const [sub, to] of Object.entries(exports))
      if (sub.startsWith(".")) subs.push([sub, firstPath(to)]);
  return subs.flatMap(([sub, to]) =>
    typeof to === "string" && !sub.includes("*")
      ? [[posix.join(name, sub), posix.join(posix.dirname(file), to)]]
      : [],
  );
}

// An export's first file, whatever the conditions it is listed under.
function firstPath(to: unknown): unknown {
  if (typeof to !== "object" || to === null) return to;
  return firstPath(Object.values(to)[0]);
}

type Shortcut = { folder: string; prefix: string; to: string };

// The `paths` of each tsconfig ("@/*": ["./src/*"]).
function shortcutsOf(tree: Tree): Shortcut[] {
  return tree.files
    .filter((file) => /(?:^|\/)tsconfig[\w.]*\.json$/.test(file))
    .flatMap((file) => {
      const config = parsed(tree.read(file)) as {
        compilerOptions?: { paths?: Record<string, string[]> };
      };
      const folder = posix.dirname(file);
      return Object.entries(config.compilerOptions?.paths ?? {}).map(
        ([name, [to = ""]]) => ({
          folder: folder === "." ? "" : `${folder}/`,
          prefix: name.replace(/\*$/, ""),
          to: to.replace(/\*$/, ""),
        }),
      );
    });
}

// A settings file's JSON, comments allowed (tsconfig); {} when it is none.
function parsed(text: string): object {
  const bare = text.replace(
    /("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (_, string: string | undefined) => string ?? "",
  );
  try {
    const value: unknown = JSON.parse(bare.replace(/,(\s*[}\]])/g, "$1"));
    return typeof value === "object" && value !== null ? value : {};
  } catch {
    return {};
  }
}
