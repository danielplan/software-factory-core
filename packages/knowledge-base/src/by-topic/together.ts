// The indexes after the move: two that become one page (the first one's
// page, then what the second one says, under a heading with the second one's
// title), and the titles of the new sections.

import { isOverview, overviewAside } from "../overviews.ts";
import { trailOf } from "./trail.ts";

const MARK = /^<!-- Written from the pages.*-->\s*$/m;
const TYPE = /^\*\*Type:\*\* .*(?:\r?\n(?!\s*\r?\n).+)*/m;

export const titleOf = (text: string): string | undefined =>
  /^# (.*)$/m.exec(text)?.[1]?.trim();

// The old sections' own names give way to the new ones', as Kobble's Docs
// page says them; a title a team chose stays.
const TITLES: Record<string, [RegExp, string]> = {
  "built/index.md": [/^# (?:explanation|reference)$/im, "# How it's built"],
  "guides/index.md": [
    /^# (?:how-to(?: guides)?|how-tos|tutorials)$/im,
    "# Guides",
  ],
};

// `index` is its new path inside docs/.
export function retitled(index: string, text: string): string {
  const [old, now] = TITLES[index] ?? [];
  return old && now ? text.replace(old, now) : text;
}

// `there`: the first page was at the new place already, so the second is an
// old one a branch brought back; only what the first lacks is added.
export function together(
  first: string,
  second: string,
  there: boolean,
): string {
  const twice = isOverview(first) && isOverview(second);
  const said = below(bodyOf(twice ? overviewAside(second) : second));
  // Both lists are written from the pages: the first one now lists them all.
  const body = (twice ? said.replace(MARK, "") : said).trim();
  const more = there ? lacking(first, body) : body;
  if (more === "") return first;
  const heading = `## ${titleOf(second) ?? "More"}`;
  const start = first.trimEnd();
  // Its own part is there from the first time.
  if (there && start.split("\n").includes(heading))
    return `${start}${more.startsWith("- ") ? "\n" : "\n\n"}${more}\n`;
  return `${start}\n\n${heading}\n\n${more}\n`;
}

// A page without its title, its trail and its type line.
function bodyOf(text: string): string {
  const trail = trailOf(text) ?? { from: 0, to: 0 };
  return (text.slice(0, trail.from) + text.slice(trail.to))
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
    .replace(TYPE, "")
    .replace(/^# .*$/m, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Its headings one level down, as they stand under a heading now.
function below(text: string): string {
  let code = false;
  return text
    .split("\n")
    .map((line) => {
      if (/^\s*(?:```|~~~)/.test(line)) code = !code;
      return !code && /^#{2,5} /.test(line) ? `#${line}` : line;
    })
    .join("\n");
}

// The paragraphs and list items of a text that a page does not have.
function lacking(page: string, text: string): string {
  const plain = (words: string) => words.replace(/\s+/g, " ").trim();
  const there = plain(page);
  return text
    .split(/\n(?=\s*\n|[-*] |\d+\. )/)
    .filter((block) => {
      const words = plain(block).replace(/^#+ /, "");
      return words !== "" && !there.includes(words);
    })
    .join("\n")
    .trim();
}
