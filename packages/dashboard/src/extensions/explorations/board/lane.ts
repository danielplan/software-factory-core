// A prototype on the board as one timeline lane, like a git graph: its
// versions left to right, each joined to the one it was made on. A change
// made on the newest version of a row continues it; one made on an earlier
// version (Explore from here) starts a new row off it; going back is a new
// version on top, so it continues its row. Variants fork the lane: from
// the version they started at, each has a row of its own, its tip live
// with Pick this. Once one is picked the lane goes on as one row, showing
// the variant kept, and what was picked over what sits on the fork. Only
// the newest version runs: the tip of a live row is live, every other
// version a small picture. Long lanes fold their oldest versions into a
// stub. Plain rules, so they are checked; where things go is lane-size.ts.

import {
  type HistoryRow,
  historyOf,
  type Made,
  pictureOf,
} from "./history-rows.ts";

export type LaneBox = {
  id: string;
  // Its version (none for a prototype not made yet).
  row: HistoryRow | null;
  // The variant it shows ("" when it has none to switch between).
  variant: string;
  picture: string | null;
  lane: number;
  col: number;
  // The newest version: it runs, with Open and the phone.
  live: boolean;
  // What was picked over what, on the fork into it.
  picked: HistoryRow | null;
  // The next change starts from it (Explore from here).
  startsHere: boolean;
};

export type Lane = {
  boxes: LaneBox[];
  // From a box (or the stub of the folded versions, "stub") into a box.
  lines: { from: string; to: string }[];
  // The versions and choices folded into the stub, newest first.
  folded: HistoryRow[];
  // The box the choice's arrow meets: the version the variants fork from.
  fork: string | null;
  // Live rows: one a variant, or one.
  variants: string[];
};

// The most columns of versions shown; the older ones fold into the stub.
export const MOST_COLUMNS = 5;

const variantsOf = (row: HistoryRow) =>
  (row.version.variants ?? []).map((one) => one.key);

const forked = (row: HistoryRow) => variantsOf(row).length > 1;

export function laneOf(made: Made, exploration: string): Lane {
  const all = historyOf(made, exploration).reverse();
  const versions = all.filter((one) => one.number !== null);
  const current = versions.at(-1);
  if (!current) return firstOnly(made);
  const parent = parentsOf(versions);
  const grid = gridOf(versions, parent);
  // The newest version and the ones before it that had its variants.
  const run: HistoryRow[] = [];
  for (let at: HistoryRow | null = current; at && forked(at); at = parent(at))
    run.unshift(at);
  const live = run.length > 0 ? variantsOf(current) : [];
  const fork = run[0] ? parent(run[0]) : null;
  const lanes = lanesOf(grid, current, live);
  const boxes = versions.flatMap((row) => {
    const at = grid.get(row);
    if (!at) return [];
    const keys = run.includes(row)
      ? live.filter((key) => variantsOf(row).includes(key))
      : [shownVariant(all, row)];
    return keys.map((variant) => ({
      id: `${row.version.commit ?? ""}:${variant}`,
      row,
      variant,
      picture:
        pictureOf(exploration, made.key, row.version, variant) ?? row.picture,
      lane: lanes(at.git, run.includes(row) ? variant : null),
      col: at.col,
      live: row === current,
      picked: pickedOn(all, row, parent),
      startsHere:
        made.startsFrom !== undefined && row.version.commit === made.startsFrom,
    }));
  });
  const lines = boxes.flatMap((box) => {
    const from = parent(box.row);
    const source =
      boxes.find((one) => one.row === from && one.variant === box.variant) ??
      boxes.find((one) => one.row === from);
    return source ? [{ from: source.id, to: box.id }] : [];
  });
  const forkBox = boxes.find((one) => one.row === fork) ?? null;
  return folded(all, {
    boxes,
    lines,
    folded: [],
    fork: live.length > 1 ? (forkBox?.id ?? null) : null,
    variants: live,
  });
}

// A prototype not made yet: its one card.
function firstOnly(made: Made): Lane {
  const variants = (made.variants ?? []).map((one) => one.key);
  const live = variants.length > 1 ? variants : [""];
  return {
    boxes: live.map((variant, lane) => ({
      id: `:${variant}`,
      row: null,
      variant,
      picture: null,
      lane,
      col: 0,
      live: true,
      picked: null,
      startsHere: false,
    })),
    lines: [],
    folded: [],
    fork: null,
    variants: variants.length > 1 ? variants : [],
  };
}

// The version each was made on: the one it names (Explore from here), or
// else the one before it (going back is a new version on top).
function parentsOf(versions: HistoryRow[]) {
  const before = new Map<HistoryRow, HistoryRow | null>();
  versions.forEach((row, at) => {
    const named =
      row.version.kind === "back"
        ? undefined
        : versions.find((one) => one.version.commit === row.version.on);
    before.set(row, named ?? versions[at - 1] ?? null);
  });
  return (row: HistoryRow) => before.get(row) ?? null;
}

// Each version's row and column, as a git graph draws them: on the row of
// the version it was made on when that was the row's newest, else on a new
// row; a column right of the version it was made on.
function gridOf(
  versions: HistoryRow[],
  parent: (row: HistoryRow) => HistoryRow | null,
) {
  const grid = new Map<HistoryRow, { git: number; col: number }>();
  // The newest version of each row so far.
  const tips = new Set<HistoryRow>();
  let rows = 0;
  for (const row of versions) {
    const on = parent(row);
    const at = on ? grid.get(on) : undefined;
    const col = at ? at.col + 1 : 0;
    const continues = on !== null && at !== undefined && tips.has(on);
    const git = continues ? at.git : rows++;
    if (on) tips.delete(on);
    tips.add(row);
    grid.set(row, { git, col });
  }
  return grid;
}

// The lanes drawn: each git row, the newest version's split into one a
// live variant.
function lanesOf(
  grid: Map<HistoryRow, { git: number; col: number }>,
  current: HistoryRow,
  live: string[],
) {
  const split = grid.get(current)?.git ?? 0;
  const many = Math.max(1, live.length);
  return (git: number, variant: string | null) => {
    if (git < split) return git;
    if (git > split) return git + many - 1;
    return split + Math.max(0, variant ? live.indexOf(variant) : 0);
  };
}

// The variant an earlier version shows: the one picked after it, or the
// one shown then; none named where there was one way.
function shownVariant(all: HistoryRow[], row: HistoryRow): string {
  if (!forked(row)) return "";
  const after = all.slice(all.indexOf(row) + 1);
  const picked = after.find((one) => one.version.kind === "chose");
  return (
    picked?.version.kept?.key ?? row.version.variant ?? variantsOf(row)[0] ?? ""
  );
}

// What was picked over what, on the first version of the variants it was
// picked among.
function pickedOn(
  all: HistoryRow[],
  row: HistoryRow,
  parent: (row: HistoryRow) => HistoryRow | null,
): HistoryRow | null {
  const before = parent(row);
  if (!forked(row) || (before && forked(before))) return null;
  const after = all.slice(all.indexOf(row) + 1);
  const next = after.find(
    (one) =>
      one.version.kind === "chose" || (one.number !== null && !forked(one)),
  );
  return next?.version.kind === "chose" ? next : null;
}

// The oldest columns folded into the stub, once there are too many.
function folded(all: HistoryRow[], lane: Lane): Lane {
  const columns = Math.max(...lane.boxes.map((box) => box.col)) + 1;
  if (columns <= MOST_COLUMNS) return lane;
  const cut = columns - (MOST_COLUMNS - 1);
  const kept = lane.boxes.filter((box) => box.col >= cut);
  const gone = new Set(
    lane.boxes.filter((box) => box.col < cut).map((box) => box.id),
  );
  const lanes = [...new Set(kept.map((box) => box.lane))].sort((a, b) => a - b);
  const boxes = kept.map((box) => ({
    ...box,
    col: box.col - cut + 1,
    lane: lanes.indexOf(box.lane),
  }));
  const oldest = new Set(
    lane.boxes.filter((box) => box.col < cut).map((box) => box.row),
  );
  return {
    ...lane,
    boxes,
    lines: lane.lines.flatMap((line) => {
      if (gone.has(line.to)) return [];
      return [gone.has(line.from) ? { ...line, from: "stub" } : line];
    }),
    folded: all
      .filter(
        (row) =>
          oldest.has(row) || (row.number === null && precedes(all, row, kept)),
      )
      .reverse(),
    fork: lane.fork && gone.has(lane.fork) ? "stub" : lane.fork,
  };
}

// A choice before the first version still shown.
function precedes(all: HistoryRow[], row: HistoryRow, kept: LaneBox[]) {
  const shown = kept.map((box) => (box.row ? all.indexOf(box.row) : Infinity));
  return all.indexOf(row) < Math.min(...shown);
}
