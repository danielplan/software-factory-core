// Where each file of a knowledge base sorted by kind goes when it is sorted
// by topic. `newPlace` (layout.ts) says it for one path; here for all of
// them, with what to do when two want the same place: indexes are brought
// together, any other file gets a name of its own. Paths are inside docs/.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { posix } from "node:path";

import { newPlace } from "../layout.ts";

// The folders of the layout by kind, as a path starts with them.
export const OLD = "(?:reference|how-to|explanation|tutorials)";

// Every old folder with a new place of its own, the most specific first.
const OLD_FOLDERS = [
  "reference/ui",
  "reference/design",
  "reference/brand",
  "reference/features",
  "reference/lessons",
  "reference",
  "explanation",
  "how-to",
  "tutorials",
];

// Whose page comes first where two are brought together.
const FIRST = ["explanation/", "how-to/", "reference/ui/"];

export type Together = {
  into: string;
  // The old indexes, in order.
  from: string[];
  // One was at the new place already: they come after it.
  there: boolean;
};

export type Moves = {
  // Old path to new, for every file that moves.
  files: Map<string, string>;
  // Indexes that become one.
  together: Together[];
  // Files whose new place was taken, and the name each got instead.
  renamed: { from: string; wanted: string; to: string }[];
};

export const isIndex = (path: string): boolean =>
  posix.basename(path) === "index.md";

// `twins`: files whose content is at the new place already; the one there
// stands for them.
// `astray`: files outside every section, with the old path each was meant
// for (astray.ts).
export function movesOf(
  inside: string[],
  astray = new Map<string, string>(),
  twins = new Set<string>(),
): Moves {
  const moving = inside
    .flatMap((from) => {
      const to = newPlace(astray.get(from) ?? from);
      return to === null ? [] : [{ from, to }];
    })
    .toSorted((a, b) => rank(a.from) - rank(b.from) || inOrder(a.from, b.from));
  const leaves = new Set(moving.map(({ from }) => from));
  const there = new Set(inside.filter((path) => !leaves.has(path)));
  // Some computers take "Design" and "design" for the same name.
  const taken = new Set(inside.map(lower));
  const files = new Map<string, string>();
  const indexes = new Map<string, string[]>();
  const renamed: Moves["renamed"] = [];
  for (const { from, to } of moving) {
    const alone = !twins.has(from) && !isIndex(to) && taken.has(lower(to));
    const place = alone ? freeName(from, to, taken) : to;
    if (alone) renamed.push({ from, wanted: to, to: place });
    if (isIndex(to)) indexes.set(to, [...(indexes.get(to) ?? []), from]);
    files.set(from, place);
    taken.add(lower(place));
  }
  const together = [...indexes]
    .map(([into, from]) => ({ into, from, there: there.has(into) }))
    .filter(({ from, there: before }) => before || from.length > 1);
  return { files, together, renamed };
}

const lower = (path: string): string => path.toLowerCase();
const inOrder = (a: string, b: string): number => a.localeCompare(b);
const rank = (from: string): number =>
  FIRST.some((folder) => from.startsWith(folder)) ? 0 : 1;

// A name nothing has yet: "colours-from-design.md", then "-2", "-3".
function freeName(from: string, wanted: string, taken: Set<string>): string {
  const { dir, name, ext } = posix.parse(wanted);
  const folder = OLD_FOLDERS.find((one) => from.startsWith(`${one}/`)) ?? "";
  for (let count = 1; ; count += 1) {
    const more = count === 1 ? "" : `-${String(count)}`;
    const own = `${name}-from-${posix.basename(folder)}${more}${ext}`;
    if (!taken.has(lower(posix.join(dir, own)))) return posix.join(dir, own);
  }
}

// Where a file or folder is after the moves; the same path when it stays.
export function placeAfter(moves: Moves, inside: string): string {
  return moves.files.get(inside) ?? newPlace(inside) ?? inside;
}

// Where a page at a new place may have stood before: a branch from before
// the move brings pages, and changes to pages, written for the old place.
export function placesBefore(inside: string): string[] {
  return OLD_FOLDERS.flatMap((folder) => {
    const to = newPlace(folder) ?? "";
    if (!inside.startsWith(`${to}/`)) return [];
    const before = folder + inside.slice(to.length);
    return newPlace(before) === inside ? [before] : [];
  });
}
