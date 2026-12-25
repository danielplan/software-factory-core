// software-factory check-size [file…]: files stay small. A big file is
// where parallel pull requests meet: two cards that each add a few lines to
// the same long file, or change two words of the same paragraph-long line,
// collide in a merge conflict. So a file the commit stages keeps to three
// limits: code at most CODE_LINES lines, no line longer than LINE_CHARACTERS
// characters (but in JSON, whose strings can't be broken), a page at most
// LONG_PAGE_WORDS words. A file already past a
// limit is not blocked, but it may not grow past it further: the card that
// touches it moves a part out first, so big files only shrink.
//
// The pre-commit hook gives it the staged files (lefthook.yml); it reads
// what is staged and compares it with the last commit. A commit that finishes
// a merge has two last commits: a file passes when it passes against either,
// so what main brought in (already checked there) doesn't count as the
// card's growth.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";

import { findFactory } from "@software-factory/core";
import { GIT, LONG_PAGE_WORDS } from "@software-factory/knowledge-base";

type Out = (line: string) => void;

export const CODE_LINES = 400;
export const LINE_CHARACTERS = 300;

// The versions of a file to compare: what the commit would hold, and what
// the last commit held (undefined: a new file); in a merge, also what the
// branch being merged in holds.
export type Versions = (file: string) => {
  now: string | undefined;
  before: string | undefined;
  merged?: { theirs: string | undefined };
};

const CODE = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".svelte",
  ".vue",
  ".astro",
  ".py",
  ".rb",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".swift",
  ".php",
  ".cs",
  ".css",
  ".scss",
]);

// Folders whose files are written by a program or kept as history, never
// grown by hand: they keep no limit. The skills the core copies into a
// factory (.claude/, .agents/) and Kobble's records are the core's to
// write, and every upgrade writes them whole.
const LEFT_ALONE =
  /(^|\/)(node_modules|dist|build|coverage|\.svelte-kit|\.next|vendor|runs|sources|migrations|__snapshots__|fixtures|\.claude|\.agents|\.codex|factory\/kobble)\//;

// A product's words for one language (locales/en.json, i18n/de/orders.json)
// grow with every screen, so they count as code.
// Change logs are history: every card and every upgrade adds a line, and
// they are never edited by hand, so they keep no limit (like runs/).
const HISTORY_PAGE = /(^|\/)(CHANGES|CHANGELOG)\.md$/;

// The list of decisions is written from the records (check-docs --write).
const WRITTEN_PAGE = /(^|\/)(docs|context)\/decisions\/([^/]+\/)?index\.md$/;

const WORDS_FILE = /(^|\/)(locales?|i18n|lang|messages)\/.*\.json$/;

type Kind = "code" | "page";

function kindOf(file: string): Kind | undefined {
  if (
    LEFT_ALONE.test(file) ||
    HISTORY_PAGE.test(file) ||
    WRITTEN_PAGE.test(file) ||
    /\.(min|generated|gen)\./.test(file)
  )
    return undefined;
  if (/\.d\.ts$/.test(file)) return undefined;
  const extension = extname(file).toLowerCase();
  if (CODE.has(extension) || WORDS_FILE.test(file)) return "code";
  if (extension === ".md") return "page";
  return undefined;
}

const lineCount = (text: string): number =>
  text === "" ? 0 : text.replace(/\n$/, "").split("\n").length;

// A long line counts unless it can't be broken: a table row, or one word
// (a web address, a key, a picture's data).
const longLines = (text: string): number =>
  text
    .split("\n")
    .filter(
      (line) =>
        line.length > LINE_CHARACTERS &&
        !line.trimStart().startsWith("|") &&
        /\s/.test(line.trim()),
    ).length;

const wordCount = (text: string): number =>
  text.split(/\s+/).filter(Boolean).length;

// Past the limit and more than before (a new file: anything past it).
const grewPast = (
  now: number,
  before: number | undefined,
  limit: number,
): boolean => now > limit && (before === undefined || now > before);

function codeProblem(
  file: string,
  now: string,
  before: string | undefined,
): string | undefined {
  const lines = lineCount(now);
  const old = before === undefined ? undefined : lineCount(before);
  if (!grewPast(lines, old, CODE_LINES)) return undefined;
  const size = `${file}: ${String(lines)} lines`;
  return old === undefined
    ? `${size}, over ${String(CODE_LINES)}. Split it by what each part does, into files of their own.`
    : `${size}, ${String(lines - old)} more, and already over ${String(CODE_LINES)}. Move a part that changes on its own into a file of its own, so this one gets smaller, not bigger.`;
}

function pageProblem(
  file: string,
  now: string,
  before: string | undefined,
): string | undefined {
  const words = wordCount(now);
  const old = before === undefined ? undefined : wordCount(before);
  if (!grewPast(words, old, LONG_PAGE_WORDS)) return undefined;
  const longer =
    old === undefined ? "" : `, and longer than before (${String(old)})`;
  return `${file}: ${String(words)} words, over ${String(LONG_PAGE_WORDS)}${longer}. Split the page by the questions it answers, one page each, and link them from its index.`;
}

function lineProblem(
  file: string,
  now: string,
  before: string | undefined,
): string | undefined {
  // A JSON string can't be broken over lines without changing it.
  if (file.endsWith(".json")) return undefined;
  const more = longLines(now) - (before === undefined ? 0 : longLines(before));
  if (more <= 0) return undefined;
  const one = more === 1;
  return `${file}: ${String(more)} more line${one ? "" : "s"} over ${String(LINE_CHARACTERS)} characters. Break ${one ? "it" : "them"}: one sentence or one item per line (in a long text in code too), so two changes to one paragraph don't collide.`;
}

// The problems of one file, each with what to do.
export function sizeProblems(
  file: string,
  now: string,
  before: string | undefined,
): string[] {
  const kind = kindOf(file);
  if (!kind) return [];
  const size =
    kind === "code"
      ? codeProblem(file, now, before)
      : pageProblem(file, now, before);
  return [size, lineProblem(file, now, before)].filter(
    (problem): problem is string => problem !== undefined,
  );
}

// What git stages and what the last commit holds; with nothing staged for a
// file (one named by hand, before `git add`), the file as it is.
function gitVersions(root: string): Versions {
  const show = (spec: string): string | undefined => {
    try {
      return execFileSync(GIT, ["show", spec], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        maxBuffer: 64 * 1024 * 1024,
      });
    } catch {
      return undefined;
    }
  };
  const merging = show("MERGE_HEAD") !== undefined;
  return (file) => {
    const onDisk = resolve(root, file);
    const staged = show(`:${file}`);
    const before = show(`HEAD:${file}`);
    const now =
      staged === undefined || staged === before
        ? existsSync(onDisk)
          ? readFileSync(onDisk, "utf8")
          : staged
        : staged;
    return merging
      ? { now, before, merged: { theirs: show(`MERGE_HEAD:${file}`) } }
      : { now, before };
  };
}

export function checkSizeHere(
  from: string,
  files: string[],
  out: Out,
  versions?: Versions,
): number {
  const factory = findFactory(resolve(from));
  if (!factory) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  const root = dirname(factory);
  const read = versions ?? gitVersions(root);
  const problems = files
    .map((file) => relative(root, resolve(from, file)).split("\\").join("/"))
    .flatMap((file) => {
      const { now, before, merged } = read(file);
      if (now === undefined) return [];
      const problems = sizeProblems(file, now, before);
      if (problems.length === 0 || !merged) return problems;
      return sizeProblems(file, now, merged.theirs).length === 0
        ? []
        : problems;
    });
  if (problems.length === 0) return 0;
  out("Files stay small, so parallel pull requests don't collide:");
  for (const problem of problems) out(`  ✗ ${problem}`);
  out(
    "A file already over a limit may stay as it is, but not grow: move a part out in the same commit.",
  );
  return 1;
}
