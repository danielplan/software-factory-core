// The class values a part's code holds, so a screen way copies them as they
// are (a Tailwind step, a radius, a shadow) instead of guessing pixels from
// the picture of the part. Only strings that are made of class names count:
// a sentence in the code is not one.

const MOST_STRINGS = 4;
const MOST_LETTERS = 400;

// The words that are a class on their own, without a dash or a variant.
const PLAIN = new Set([
  "flex",
  "grid",
  "block",
  "inline",
  "hidden",
  "border",
  "rounded",
  "shadow",
  "relative",
  "absolute",
  "fixed",
  "sticky",
  "truncate",
  "italic",
  "underline",
  "outline",
  "ring",
  "transition",
  "contents",
  "container",
  "grow",
  "shrink",
  "isolate",
]);

// What a class is made of; a sentence has spaces and capitals and plain
// words in it, which the next check turns away.
const CLASS_LETTERS = /^[\w:[\]/.%#&>*(),=!-]+$/;

function isClass(token: string): boolean {
  if (!CLASS_LETTERS.test(token)) return false;
  return PLAIN.has(token) || token.includes("-") || token.includes(":");
}

// Where a string is a module or a key, not a class.
const IMPORTED = /(?:\bfrom|\bimport|\brequire\(|\bimport\()\s*$/;
// Where the code puts a class: an attribute, or the call that joins classes.
const CLASS_SLOT =
  /(?:\bclass(?:Name)?\s*=\s*\{?|\b(?:cn|cva|clsx|twMerge)\(\s*)$/;

const STRING = /"([^"\n]{3,200})"|'([^'\n]{3,200})'|`([^`\n$]{3,200})`/g;

// Is this string, found after `before` in the code, a list of classes?
function isClassList(text: string, before: string): boolean {
  const tokens = text.split(/\s+/);
  if (!tokens.every(isClass) || IMPORTED.test(before)) return false;
  // One name alone is too likely to be an id or a package: it counts only
  // where the code says it is a class.
  return tokens.length > 1 || CLASS_SLOT.test(before);
}

// The distinct class strings of a source file, in order, as many as fit.
export function classStrings(source: string): string[] {
  const found: string[] = [];
  let letters = 0;
  for (const match of source.matchAll(STRING)) {
    const text = (match.slice(1).find(Boolean) ?? "").trim();
    const at = match.index;
    const before = source.slice(Math.max(0, at - 40), at);
    if (found.includes(text) || !isClassList(text, before)) continue;
    letters += text.length;
    if (found.length >= MOST_STRINGS || letters > MOST_LETTERS) break;
    found.push(text);
  }
  return found;
}
