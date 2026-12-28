// How a knowledge base's folders are named: by topic, the six names Kobble's
// Docs page shows, so a page's place on the screen is its folder: design/,
// features/, built/, guides/, decisions/, lessons/ (and sources/). They were
// named by kind of page before (tutorials/, how-to/, reference/,
// explanation/); `newPlace` says where each old folder's pages go, for the
// upgrade that moves them and the check that finds one left behind. Nothing
// else knows the old names.

import { posix } from "node:path";

// The page kinds ("**Type:**") each folder holds. An index.md is always
// "Index", and decisions/ and sources/ have rules of their own.
export const FOLDER_KINDS: Record<string, string[]> = {
  design: ["Reference"],
  features: ["Reference"],
  built: ["Explanation", "Reference"],
  guides: ["How-to", "Tutorial"],
  lessons: ["Reference"],
};

// The pages every knowledge base keeps, as the template starts it: the index,
// each section's index, and how the knowledge base is kept. design/ comes
// with the first design page: a product without screens has none.
export const SHAPE: readonly string[] = [
  "index.md",
  "features/index.md",
  "built/index.md",
  "built/conventions/index.md",
  "guides/index.md",
  "guides/maintain-the-knowledge-base.md",
  "decisions/index.md",
  "lessons/index.md",
];

// Old folder to new, the most specific first.
const PLACES: readonly (readonly [string, string])[] = [
  ["reference/ui", "design"],
  ["reference/design", "design"],
  ["reference/brand", "design/brand"],
  ["reference/features", "features"],
  ["reference/lessons", "lessons"],
  ["reference", "built"],
  ["explanation", "built"],
  ["how-to", "guides"],
  ["tutorials", "guides"],
];

// Where a file or folder of the old folders goes, by its path inside the
// knowledge base; null when it stays where it is. Two old
// paths can share a new one (both section indexes of built/ and guides/):
// whoever moves them brings the two together.
export function newPlace(inside: string): string | null {
  const path = posix.normalize(inside);
  for (const [from, to] of PLACES) {
    if (path === from) return to;
    if (path.startsWith(`${from}/`)) return to + path.slice(from.length);
  }
  return null;
}
