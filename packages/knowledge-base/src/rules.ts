// The knowledge-base rules that no standard tool checks, inside every folder
// named `context/` (the template, a factory from before 0.6.0), inside the
// knowledge base checked as such (a project's docs/) and inside each folder
// named as one (the core's own docs/, checked with the rest of its
// repository):
// - every page sits in a Diátaxis folder, and its "**Type:**" line matches
//   the folder and says which question the page answers ("Answers:");
// - decision records are MADR: NNNN-title.md, front matter, the three headings;
// - every page is linked from another Markdown file (no orphans);
// - no two decisions have the same number, and their list is the one written
//   from the records (decisions.ts);
// - pages and blueprints say what is true now: no "run NNN" headings;
// - the knowledge base keeps its shape: its index and every section's
//   index (SKELETON), so each kind of page has its home.

import { dirname, posix } from "node:path";

import {
  DECISION_INDEX,
  DECISION_NAME,
  LIST_COMMAND,
  sameNumbers,
  writtenLists,
} from "./decisions.ts";
import type { Problem } from "./problem.ts";

const KINDS: Record<string, string> = {
  tutorials: "Tutorial",
  "how-to": "How-to",
  reference: "Reference",
  explanation: "Explanation",
};
const SECTIONS = new Set([...Object.keys(KINDS), "decisions", "sources"]);
const MADR_HEADINGS = [
  "## Context and Problem Statement",
  "## Considered Options",
  "## Decision Outcome",
];
const DECISION_FIELDS = ["status", "date", "decision-makers"];
// The pages every knowledge base keeps, as the template starts it: the
// index, each section's index, and how the knowledge base is kept.
export const SKELETON = [
  "index.md",
  "tutorials/index.md",
  "how-to/index.md",
  "how-to/maintain-the-knowledge-base.md",
  "reference/index.md",
  "reference/features/index.md",
  "reference/conventions/index.md",
  "reference/lessons/index.md",
  "explanation/index.md",
  "decisions/index.md",
];
const TYPE_START = "**Type:** ";
const OUTSIDE =
  "Page outside the Diátaxis sections (use tutorials/, how-to/, reference/, explanation/ or decisions/)";

// A page longer than this many words gets a hint to split it: a page is about
// a screen or two (how-to/maintain-the-knowledge-base.md).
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

function decisionProblems(name: string, text: string): string[] {
  const problems: string[] = [];
  if (!DECISION_NAME.test(name))
    problems.push(
      "Decision not named NNNN-title.md (at least four digits, then b, c… for a second one)",
    );
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1];
  for (const field of DECISION_FIELDS)
    if (!front || !new RegExp(`^${field}: .+`, "m").test(front))
      problems.push(`Decision without "${field}:" front matter`);
  for (const heading of MADR_HEADINGS)
    if (!text.includes(`\n${heading}\n`))
      problems.push(`Decision without "${heading}"`);
  return problems;
}

function typeProblems(section: string, isIndex: boolean, text: string) {
  const expected = isIndex ? "Index" : (KINDS[section] ?? "");
  const line = text
    .split("\n")
    .find((each) => each.startsWith(TYPE_START))
    ?.slice(TYPE_START.length);
  if (line === undefined)
    return [`Page without a "**Type:** ${expected}" line`];
  const kind = /^[A-Za-z-]+/.exec(line)?.[0] ?? "";
  if (kind !== expected)
    return [
      `Page in ${section}/ says "**Type:** ${kind}", expected "${expected}"`,
    ];
  if (!/ · Answers: \S/.test(line.slice(kind.length)))
    return ['Type line without "· Answers: <question>"'];
  return [];
}

// What is wrong with one page of a knowledge base, by its path inside it.
export function pageProblems(inside: string, text: string): string[] {
  const [section = ""] = inside.split("/");
  const name = posix.basename(inside);
  const nested = inside.includes("/");
  if (!nested)
    return inside === "index.md" ? typeProblems("", true, text) : [OUTSIDE];
  if (!SECTIONS.has(section)) return [OUTSIDE];
  if (section === "sources") return [];
  const isIndex = name === "index.md";
  if (section === "decisions" && !isIndex) return decisionProblems(name, text);
  return typeProblems(section, isIndex, text);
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

// A page of a knowledge base past a screen or two; the list of decisions
// grows with each one, and nobody writes it by hand.
function pageLength(file: string, inside: string, text: string): Problem[] {
  return DECISION_LIST.test(inside) ? [] : lengthHint(file, text);
}

// pages: every Markdown file under the root checked, with its text; whole:
// the root checked is a knowledge base itself (a project's docs/); bases: the
// folders under the root that are knowledge bases, each keeping the shape.
export function checkRules(
  pages: Map<string, string>,
  whole = false,
  bases: string[] = [],
): Problem[] {
  const problems = decisionsProblems(pages, whole, bases);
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
  return SKELETON.flatMap((page) => {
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
