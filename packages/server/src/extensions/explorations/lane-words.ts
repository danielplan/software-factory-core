// A prototype's lane on the board, in the short words Doodle and the Expert
// read (decision 0036): its versions run left to right like a git graph,
// one row each line of work. A change on the newest version of a row
// continues it; one explored from an earlier version starts a new row off
// it; going back is a new version on top of its row. Variants fork the lane
// into one row each, from the version they started at; each row's tip runs,
// with Pick this. Only the newest version runs: other rows' tips are
// pictures. The same rules as the page's lane.ts, kept short here.

import { type Numbered, numbered } from "./history.ts";
import type { Made } from "./versions.ts";

const keysOf = (one: Numbered) =>
  (one.version.variants ?? []).map((variant) => variant.key);

const forked = (one: Numbered) => keysOf(one).length > 1;

const name = (one: Numbered) => `v${String(one.number)}`;

// The version each was made on: the one it names, else the one before.
function parentOf(versions: Numbered[], at: number): Numbered | null {
  const one = versions[at];
  const named =
    one?.version.kind === "back"
      ? undefined
      : versions.find((it) => it.version.commit === one?.version.on);
  return named ?? versions[at - 1] ?? null;
}

// The rows of the lane, each its versions in order.
function rowsOf(versions: Numbered[]): Numbered[][] {
  const rows: Numbered[][] = [];
  versions.forEach((one, at) => {
    const on = parentOf(versions, at);
    if (!on) {
      rows.push([one]);
      return;
    }
    const row = rows.find((it) => it.includes(on) && it.at(-1) === on);
    if (row) row.push(one);
    else rows.push([on, one]);
  });
  return rows;
}

// What was picked over what, after a version, as the board noted it.
function pickedAfter(all: Numbered[], one: Numbered): string {
  const after = all.slice(all.indexOf(one) + 1);
  const next = after.find(
    (it) => it.version.kind === "chose" || it.number !== null,
  );
  return next?.version.kind === "chose" ? ` (${next.version.what})` : "";
}

export function laneWords(made: Made): string {
  const all = numbered(made);
  const versions = all.filter((one) => one.number !== null);
  const current = versions.at(-1);
  if (!current) return "";
  const rows = rowsOf(versions).map((row, at) => {
    // A row after the first starts at the version it was explored off.
    const [first] = row;
    const off = at > 0 && first ? ` (explored off ${name(first)})` : "";
    const own = at > 0 ? row.slice(1) : row;
    const chain = own
      .map((one) => `${name(one)}${pickedAfter(all, one)}`)
      .join(" → ");
    const tip = row.at(-1) === current ? "running" : "a picture";
    return `    row ${String(at + 1)}${off}: ${chain} [tip, ${tip}]`;
  });
  return [`; lane, left to right:`, ...rows, forkWords(versions, current)]
    .filter(Boolean)
    .join("\n");
}

// Variants compared now: where the lane forks and the row of each.
function forkWords(versions: Numbered[], current: Numbered): string {
  if (!forked(current)) return "";
  let first = current;
  for (let at = versions.indexOf(current); at > 0; at--) {
    const on = parentOf(versions, at);
    if (!on || !forked(on)) break;
    first = on;
  }
  const from = parentOf(versions, versions.indexOf(first));
  const where = from ? `after ${name(from)}` : "from the start";
  return `    the tip forks ${where} into one row a variant (${keysOf(current).join(", ")}), each tip running with Pick this; picking one drops the others`;
}
