// The theme's own rules for plain elements (body, headings, paragraphs …):
// where a product sets its fonts and text colours. A sketch takes them from
// these rules, not from the names of the theme's tokens: a token called
// `--font-display` says nothing about which element uses it.

import { readFileSync } from "node:fs";
import { join } from "node:path";

const MOST_RULES = 8;
const MOST_LETTERS = 300;

const ELEMENT = /^(body|html|h[1-6]|p|a|button|input|label)$/;

// The blocks with no block inside them (`selector { declarations }`), as
// their selector and their declarations. A block with blocks inside (a
// layer, a media query) is looked into.
function blocks(css: string): [string, string][] {
  const found: [string, string][] = [];
  let start = 0;
  for (;;) {
    const open = css.indexOf("{", start);
    const close = css.indexOf("}", open);
    if (open < 0 || close < 0) return found;
    const inner = css.indexOf("{", open + 1);
    if (inner >= 0 && inner < close) {
      start = open + 1;
      continue;
    }
    // What came after the last `}` or `;` before the `{` is the selector.
    const before = css.slice(start, open);
    const selector = before.slice(
      Math.max(before.lastIndexOf("}"), before.lastIndexOf(";")) + 1,
    );
    found.push([selector, css.slice(open + 1, close)]);
    start = close + 1;
  }
}

// The rules of a style file that name only elements, each on one line.
export function elementRules(css: string): string[] {
  const found: string[] = [];
  for (const [selector, body] of blocks(css)) {
    const names = selector.split(",").map((name) => name.trim());
    if (!names.every((name) => ELEMENT.test(name))) continue;
    const rule = `${names.join(", ")} { ${body.replaceAll(/\s+/g, " ").trim()} }`;
    found.push(rule.slice(0, MOST_LETTERS));
  }
  return found;
}

// The element rules of the style files among the paths (from the project's
// folder), as lines `- path: rule rule`, the files that have some only.
export function elementRuleLines(project: string, paths: string[]): string[] {
  let left = MOST_RULES;
  const lines: string[] = [];
  for (const path of paths.filter((one) => one.endsWith(".css"))) {
    const rules = elementRules(readFileSync(join(project, path), "utf8")).slice(
      0,
      left,
    );
    if (rules.length === 0) continue;
    lines.push(`- ${path}: ${rules.join(" ")}`);
    left -= rules.length;
    if (left <= 0) break;
  }
  return lines;
}
