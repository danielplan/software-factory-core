// A prototype's versions on the board, left to right, the newest on the
// right: its earlier versions as small boxes (a picture and what changed),
// the current one as the prototype's card, live. An arrow leads into each
// version from the one it was made on: the one before it, or an earlier one
// the team explored from or went back to. Only the newest few earlier
// versions are boxes; the older ones fold into one stub that lists them.
// Plain rules, so they are checked.

import {
  PROTOTYPE_WIDTH,
  historyOf,
  type HistoryRow,
  type Made,
} from "./variant-cards.ts";

// An earlier version's box, the stub of the folded ones, the room for an
// arrow between two, and above them for an arrow that skips some.
export const BOX = 240;
export const STUB = 132;
export const GAP = 56;
export const ARC = 36;
// The earlier versions shown as boxes; the older ones are folded.
const MOST_SHOWN = 3;

export type Box = {
  row: HistoryRow;
  // The variants chosen just before it was made.
  choices: HistoryRow[];
  // The next change starts from it (Explore from here).
  startsHere: boolean;
};

// Where each box is, left to right: the stub (when some are folded), the
// earlier versions, then the current one.
export type Slot = { x: number; width: number };

export type Trail = {
  // The folded versions and choices, newest first.
  folded: HistoryRow[];
  boxes: Box[];
  current: Box | null;
  slots: Slot[];
  // From a slot into another; from a folded version: its number.
  arrows: { from: number; to: number; folded: number | null }[];
  // The width left of the current version's card.
  width: number;
};

// The commit a version was made on: the one it names, the one it went
// back to, or else the one before it.
function onOf(all: HistoryRow[], at: number): string | undefined {
  const { version } = all[at] ?? {};
  const named = version?.on ?? version?.from;
  if (named) return named;
  return all.slice(0, at).findLast((one) => one.number !== null)?.version
    .commit;
}

// The choices just before a version (since the version before it).
function choicesBefore(all: HistoryRow[], at: number): HistoryRow[] {
  const before = all.slice(0, at);
  const from = before.findLastIndex((one) => one.number !== null);
  return before.slice(from + 1).filter((one) => one.number === null);
}

export function trailOf(made: Made, exploration: string): Trail {
  const all = historyOf(made, exploration).reverse();
  const box = (row: HistoryRow): Box => ({
    row,
    choices: choicesBefore(all, all.indexOf(row)),
    startsHere:
      made.startsFrom !== undefined && row.version.commit === made.startsFrom,
  });
  const versions = all.filter((one) => one.number !== null);
  const current = versions.find((one) => one.current) ?? null;
  if (!current) return { ...NONE, slots: [] };
  const older = versions.filter((one) => one !== current);
  const shown = older.slice(-MOST_SHOWN);
  const folded =
    older.length > MOST_SHOWN
      ? all.slice(0, all.indexOf(shown[0] ?? current))
      : [];
  const slots = slotsOf([
    ...(folded.length > 0 ? [STUB] : []),
    ...shown.map(() => BOX),
    PROTOTYPE_WIDTH,
  ]);
  return {
    folded: [...folded].reverse(),
    boxes: shown.map(box),
    current: box(current),
    slots,
    arrows: arrowsOf(all, [...shown, current], folded),
    width: slots.at(-1)?.x ?? 0,
  };
}

const NONE = { folded: [], boxes: [], current: null, arrows: [], width: 0 };

// The boxes, left to right, a gap between each two.
function slotsOf(widths: number[]): Slot[] {
  const slots: Slot[] = [];
  for (const width of widths) {
    const last = slots.at(-1);
    slots.push({ x: last ? last.x + last.width + GAP : 0, width });
  }
  return slots;
}

// An arrow into each version placed, from the one it was made on (from
// the stub when that one is folded).
function arrowsOf(
  all: HistoryRow[],
  placed: HistoryRow[],
  folded: HistoryRow[],
): Trail["arrows"] {
  const first = folded.length > 0 ? 1 : 0;
  const slotOf = (commit: string | undefined): number | null => {
    if (commit === undefined) return null;
    const at = placed.findIndex((one) => one.version.commit === commit);
    if (at >= 0) return first + at;
    return folded.some((one) => one.version.commit === commit) ? 0 : null;
  };
  return placed.flatMap((one, at) => {
    const on = onOf(all, all.indexOf(one));
    const from = slotOf(on);
    if (from === null) return [];
    const hidden = folded.find((it) => it.version.commit === on);
    return [{ from, to: first + at, folded: hidden?.number ?? null }];
  });
}

// The prototype's width on the board: its card and its earlier versions.
export function prototypeWidth(made: Made): number {
  return trailOf(made, "").width + PROTOTYPE_WIDTH;
}
