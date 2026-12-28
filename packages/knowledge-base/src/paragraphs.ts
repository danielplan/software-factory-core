// A paragraph nobody reads to its end: a hint, not a fault, as for a long
// page (guides/maintain-the-knowledge-base.md).

import type { Problem } from "./problem.ts";

export const LONG_PARAGRAPH_WORDS = 70;

const FENCE = /^\s*(```|~~~)/;
const ITEM = /^\s*([-*+]|\d+[.)])\s/;
// Lines that are not prose and end the paragraph before them.
const NOT_PROSE = /^\s*(#{1,6}\s|\||<!--|$)/;

// The paragraphs of a page (each list item one of them), with the line each
// starts on; code, tables, headings and front matter are not among them.
function paragraphs(text: string): { line: number; words: number }[] {
  const lines = text
    .replace(/^---\n[\s\S]*?\n---\n/, (front) => front.replace(/[^\n]/g, ""))
    .split("\n");
  const found: { line: number; words: number }[] = [];
  let open = false;
  let fenced = false;
  for (const [at, line] of lines.entries()) {
    const fence = FENCE.test(line);
    if (fence) fenced = !fenced;
    if (fence || fenced || NOT_PROSE.test(line)) {
      open = false;
      continue;
    }
    const words = line.replace(ITEM, "").split(/\s+/).filter(Boolean).length;
    const last = found.at(-1);
    if (open && last && !ITEM.test(line)) last.words += words;
    else found.push({ line: at + 1, words });
    open = true;
  }
  return found;
}

export function paragraphHint(file: string, text: string): Problem[] {
  const long = paragraphs(text).filter((p) => p.words > LONG_PARAGRAPH_WORDS);
  const [first] = long;
  if (!first) return [];
  const count = `${String(long.length)} paragraph${long.length === 1 ? "" : "s"}`;
  const longest = Math.max(...long.map((p) => p.words));
  return [
    {
      file,
      line: first.line,
      message: `${count} over ${String(LONG_PARAGRAPH_WORDS)} words (the longest has ${String(longest)}): say the answer first, then use short sections and lists`,
      hint: true,
    },
  ];
}
