// What is wrong with one page of a knowledge base: a folder it does not
// belong in, a type line that is missing or does not fit the folder, a
// decision record without its MADR parts.

import { posix } from "node:path";

import { DECISION_NAME } from "./decisions.ts";
import { FOLDER_KINDS, newPlace } from "./layout.ts";

const SECTIONS = new Set([
  ...Object.keys(FOLDER_KINDS),
  "decisions",
  "sources",
]);
const MADR_HEADINGS = [
  "## Context and Problem Statement",
  "## Considered Options",
  "## Decision Outcome",
];
const DECISION_FIELDS = ["status", "date", "decision-makers"];
const TYPE_START = "**Type:** ";
const OUTSIDE = `Page outside the knowledge base's folders (use ${Object.keys(
  FOLDER_KINDS,
)
  .map((folder) => `${folder}/`)
  .join(", ")} or decisions/)`;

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
  const fitting = isIndex ? ["Index"] : (FOLDER_KINDS[section] ?? []);
  const expected = fitting.map((kind) => `"${kind}"`).join(" or ");
  const line = text
    .split("\n")
    .find((each) => each.startsWith(TYPE_START))
    ?.slice(TYPE_START.length);
  if (line === undefined)
    return [`Page without a "**Type:**" line, expected ${expected}`];
  const kind = /^[A-Za-z-]+/.exec(line)?.[0] ?? "";
  if (!fitting.includes(kind))
    return [
      `Page in ${section}/ says "**Type:** ${kind}", expected ${expected}`,
    ];
  if (!/ · Answers: \S/.test(line.slice(kind.length)))
    return ['Type line without "· Answers: <question>"'];
  return [];
}

// What is wrong with one page of a knowledge base, by its path inside it.
export function pageProblems(inside: string, text: string): string[] {
  const [section = ""] = inside.split("/");
  const name = posix.basename(inside);
  const place = newPlace(inside);
  if (place !== null)
    return [`Page in a folder that has moved: it belongs in ${place}`];
  const nested = inside.includes("/");
  if (!nested)
    return inside === "index.md" ? typeProblems("", true, text) : [OUTSIDE];
  if (!SECTIONS.has(section)) return [OUTSIDE];
  if (section === "sources") return [];
  const isIndex = name === "index.md";
  if (section === "decisions" && !isIndex) return decisionProblems(name, text);
  return typeProblems(section, isIndex, text);
}
