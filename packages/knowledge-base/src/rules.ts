// The knowledge-base rules that no standard tool checks, inside every folder
// named `context/` (the template, a factory from before 0.6.0), inside the
// knowledge base checked as such (a project's docs/) and inside each folder
// named as one (the core's own docs/, checked with the rest of its
// repository):
// - every page sits in one of its folders (layout.ts), and its "**Type:**"
//   line fits the folder and says which question the page answers
//   ("Answers:");
// - decision records are MADR: NNNN-title.md, front matter, the three headings;
// - every page is linked from another Markdown file (no orphans);
// - no two decisions have the same number, and their list is the one written
//   from the records (decisions.ts);
// - an index with the mark lists what its pages say (overviews.ts);
// - pages and blueprints say what is true now: no "run NNN" headings;
// - the knowledge base keeps its shape: its index and every section's
//   index (SHAPE), so each topic has its home.

import { dirname, posix } from "node:path";

import {
  DECISION_INDEX,
  LIST_COMMAND,
  sameNumbers,
  writtenLists,
} from "./decisions.ts";
import { SHAPE } from "./layout.ts";
import { isOverview, writtenOverview } from "./overviews.ts";
import { pageProblems } from "./page-rules.ts";
import { paragraphHint } from "./paragraphs.ts";
import type { Problem } from "./problem.ts";

// A page longer than this many words gets a hint to split it: a page is about
// a screen or two (guides/maintain-the-knowledge-base.md).
export const LONG_PAGE_WORDS = 1200;

// The knowledge base a page belongs to ("context", "company/context", a
// folder named as one, such as "docs", or "." when the folder checked is the
// knowledge base itself), and its path inside it; null when the page is not
// in one.
export function placeInContext(
  file: string,
  whole = false,
  bases: string[] = [],
): { base: string; inside: string } | null {
  if (whole) return { base: ".", inside: file };
  const named = bases.find((base) => file.startsWith(`${base}/`));
  if (named) return { base: named, inside: file.slice(named.length + 1) };
  const parts = file.split("/");
  const at = parts.indexOf("context");
  if (at < 0 || at === parts.length - 1) return null;
  return {
    base: parts.slice(0, at + 1).join("/"),
    inside: parts.slice(at + 1).join("/"),
  };
}

// The Markdown files each page links to (local links only).
function linkedFiles(pages: Map<string, string>): Set<string> {
  const linked = new Set<string>();
  for (const [file, text] of pages)
    for (const match of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]+)?\)/g)) {
      const target = match[1] ?? "";
      if (/^[a-z]+:/i.test(target) || target.startsWith("/")) continue;
      const resolved = posix.normalize(posix.join(dirname(file), target));
      if (resolved !== file) linked.add(resolved);
    }
  return linked;
}

// A heading that tells a run's story ("## Orders, run 042").
const isRunHeading = (line: string): boolean =>
  /^#{1,6} /.test(line) && /\brun \d{3}\b/i.test(line);

function runHeadings(file: string, text: string): Problem[] {
  return text
    .split("\n")
    .filter(isRunHeading)
    .map((heading) => ({
      file,
      message: `Run-diary heading: "${heading.trim()}" (link the run instead)`,
    }));
}

// A page that has grown past a screen or two: a hint to split it.
function lengthHint(file: string, text: string): Problem[] {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words <= LONG_PAGE_WORDS) return [];
  return [
    {
      file,
      message: `Long page (${String(words)} words): split it by the questions it answers, a screen or two each`,
      hint: true,
    },
  ];
}

// A folder of decisions' own index, or one in a folder below it.
const DECISION_LIST = /^decisions\/([^/]+\/)?index\.md$/;

// The records and lists of each folder of decisions, by their path in it.
function decisionFolders(
  pages: Map<string, string>,
  whole: boolean,
  bases: string[],
): Map<string, Map<string, string>> {
  const folders = new Map<string, Map<string, string>>();
  for (const [file, text] of pages) {
    const inside = placeInContext(file, whole, bases)?.inside ?? "";
    const [section, ...rest] = inside.split("/");
    if (section !== "decisions") continue;
    if (rest.length > 1 && !DECISION_LIST.test(inside)) continue;
    const name = rest.join("/");
    const folder = file.slice(0, -(name.length + 1));
    const files = folders.get(folder) ?? new Map<string, string>();
    folders.set(folder, files.set(name, text));
  }
  return folders;
}

// The same number twice, and lists that are not the records'.
function decisionSetProblems(
  folder: string,
  files: Map<string, string>,
): Problem[] {
  const problems = sameNumbers(files).map(({ file, message }) => ({
    file: posix.join(folder, file),
    message,
  }));
  const lists = new Map(
    [...files].filter(([name]) => posix.basename(name) === DECISION_INDEX),
  );
  for (const [path, written] of writtenLists(lists, files))
    if (written !== lists.get(path))
      problems.push({
        file: posix.join(folder, path),
        message: `The list of decisions is not up to date: write it with \`${LIST_COMMAND}\``,
      });
  return problems;
}

function decisionsProblems(
  pages: Map<string, string>,
  whole: boolean,
  bases: string[],
): Problem[] {
  return [...decisionFolders(pages, whole, bases)].flatMap(([folder, files]) =>
    decisionSetProblems(folder, files),
  );
}

// A page of a knowledge base past a screen or two; the list of decisions and
// the overviews grow with each page, and nobody writes them by hand.
function pageLength(file: string, inside: string, text: string): Problem[] {
  if (DECISION_LIST.test(inside) || isOverview(text)) return [];
  // A decision is a record, written once: nobody goes back to shorten it.
  const paragraphs = inside.startsWith("decisions/")
    ? []
    : paragraphHint(file, text);
  return [...lengthHint(file, text), ...paragraphs];
}

// The overviews that are not what their pages say.
function overviewProblems(
  pages: Map<string, string>,
  whole: boolean,
  bases: string[],
): Problem[] {
  return [...pages].flatMap(([file, text]) =>
    posix.basename(file) === DECISION_INDEX &&
    placeInContext(file, whole, bases) &&
    writtenOverview(file, pages) !== text
      ? [
          {
            file,
            message: `The overview is not up to date: write it with \`${LIST_COMMAND}\``,
          },
        ]
      : [],
  );
}

// pages: every Markdown file under the root checked, with its text; whole:
// the root checked is a knowledge base itself (a project's docs/); bases: the
// folders under the root that are knowledge bases, each keeping the shape.
export function checkRules(
  pages: Map<string, string>,
  whole = false,
  bases: string[] = [],
): Problem[] {
  const problems = [
    ...decisionsProblems(pages, whole, bases),
    ...overviewProblems(pages, whole, bases),
  ];
  const linked = linkedFiles(pages);
  for (const [file, text] of pages) {
    const place = placeInContext(file, whole, bases);
    if (posix.basename(file) === "BLUEPRINT.md")
      problems.push(...runHeadings(file, text));
    if (!place) continue;
    for (const message of pageProblems(place.inside, text))
      problems.push({ file, message });
    if (place.inside.startsWith("sources/")) continue;
    problems.push(...runHeadings(file, text));
    problems.push(...pageLength(file, place.inside, text));
    if (place.inside !== "index.md" && !linked.has(file))
      problems.push({
        file,
        message: "Orphan page: no other page links to it",
      });
  }
  // The shape is kept by a project's knowledge base (its docs/, checked as
  // a whole or named), not by a loose context folder.
  if (whole) problems.push(...skeletonProblems(".", pages));
  for (const base of bases) problems.push(...skeletonProblems(base, pages));
  return problems;
}

// The pages of the shape a knowledge base lacks, each a problem at the
// folder: put back from the template (the upgrade does).
function skeletonProblems(base: string, pages: Map<string, string>): Problem[] {
  return SHAPE.flatMap((page) => {
    const file = base === "." ? page : `${base}/${page}`;
    return pages.has(file)
      ? []
      : [
          {
            file,
            message:
              "Missing page of the knowledge base's shape: every knowledge base keeps its index and each section's index (take it from the template)",
          },
        ];
  });
}
