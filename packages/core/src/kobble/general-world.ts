// The general world: the states every product's screens can be in, made from
// a few rows written in the product's own tables (the "everyday" state). A
// product with no world of its own gets one this way, whatever it is: empty,
// a first visit, busy, very long values, a failing service, a slow load and
// an old record. Pure on purpose, so the rules are covered by tests; the
// exploration keeps the states (states.json), the world starts from one.

import { z } from "zod";

import { moved, type Situation, situationSchema } from "./world.ts";

// A state's key: what the board's switch and the kobold call it by.
export const stateKey = z.string().regex(/^[a-z][a-z0-9-]*$/);

// An exploration's states, in the order the switch shows them.
export const statesSchema = z.record(stateKey, situationSchema);

export type States = z.infer<typeof statesSchema>;

// What the kobold writes to make the world: rows in the product's own
// tables as an everyday state shows them, and who is signed in. `grows`:
// the tables that fill up with use (what a person makes); the others are
// what is there from the start. Without it every table grows.
export type WorldBase = {
  signed_in: Record<string, string>;
  tables: Situation["tables"];
  grows?: string[] | undefined;
};

export const BUSY_ROWS = 200;
export const SLOW_MS = 6000;
const OLD_DAYS = 400;
const DAY_MS = 86_400_000;

const LONG_TEXT = [
  "and then a great deal more text that goes on well past the end of the line,",
  "the way names, notes and messages sometimes do, until it has to wrap",
  "or be cut off somewhere, together with Pneumonoultramicroscopicsilicovolcanoconiosis",
  "and a_path/that/never/breaks/anywhere/because/it/has/no/spaces/in/it/at/all.txt",
].join(" ");

// Columns whose values are not free text (ids, times, links, a fixed list of
// words): they stay as they are in the very long state.
const NOT_TEXT =
  /(^|_)(id|ids|at|on|date|time|url|uri|link|email|phone|status|state|kind|type|role|currency|lang|language|locale|country|code|key|slug)$|^(id|status|state|kind|type|role)$/i;

type Row = Record<string, unknown>;

function growing(base: WorldBase): string[] {
  return base.grows ?? Object.keys(base.tables);
}

function mapGrowing(
  base: WorldBase,
  change: (rows: Row[], table: string) => Row[],
): Situation["tables"] {
  const grows = new Set(growing(base));
  return Object.fromEntries(
    Object.entries(base.tables).map(([table, rows]) => [
      table,
      grows.has(table) ? change(rows, table) : rows,
    ]),
  );
}

// The rows repeated up to `count`, each with an id of its own.
function busy(rows: Row[]): Row[] {
  if (rows.length === 0) return rows;
  return Array.from({ length: BUSY_ROWS }, (_, at) => {
    const row = rows[at % rows.length] ?? {};
    if (at < rows.length) return row;
    return "id" in row ? { ...row, id: `${String(row.id)}-${String(at + 1)}` } : row;
  });
}

function stretch(row: Row): Row {
  return Object.fromEntries(
    Object.entries(row).map(([column, value]) => [
      column,
      typeof value === "string" &&
      value.trim() !== "" &&
      !NOT_TEXT.test(column) &&
      moved(value, DAY_MS) === value
        ? `${value} ${LONG_TEXT}`
        : value,
    ]),
  );
}

// The states, the everyday one first, each started at `now` (its times are
// written for that moment).
export function generalStates(base: WorldBase, now: Date): States {
  const clock = now.toISOString();
  const state = (
    name: string,
    about: string,
    tables: Situation["tables"],
    flags: Pick<Situation, "failing" | "slow_ms"> = {},
  ): Situation => ({
    name,
    about,
    clock,
    signed_in: { ...base.signed_in },
    tables,
    ...flags,
  });
  const everyday = state(
    "An everyday day",
    "A few made-up rows, as the screens usually show them.",
    base.tables,
  );
  const states: States = { everyday };
  const nothing = mapGrowing({ ...base, grows: undefined }, () => []);
  states.empty = state("Empty", "No data at all yet.", nothing);
  const fresh = mapGrowing(base, () => []);
  // The same as empty when everything grows: one is enough.
  if (JSON.stringify(fresh) !== JSON.stringify(nothing))
    states["first-visit"] = state(
      "First visit",
      "Signed in for the first time: what is there from the start, nothing of one's own yet.",
      fresh,
    );
  states.busy = state(
    `Busy: ${String(BUSY_ROWS)} rows`,
    `Every table that fills with use holds ${String(BUSY_ROWS)} rows.`,
    mapGrowing(base, busy),
  );
  states["long-values"] = state(
    "Very long values",
    "Names, notes and messages that run far past the end of the line.",
    mapGrowing({ ...base, grows: Object.keys(base.tables) }, (rows) =>
      rows.map(stretch),
    ),
  );
  states["service-failing"] = state(
    "Service failing",
    "The service behind the screens does not answer: the problem screen.",
    base.tables,
    { failing: true },
  );
  states["slow-load"] = state(
    "Slow load",
    `The service takes ${String(SLOW_MS / 1000)} seconds to answer: the loading screen.`,
    base.tables,
    { slow_ms: SLOW_MS },
  );
  states["old-record"] = state(
    "Old record",
    "What was made is more than a year old.",
    mapGrowing(
      base,
      (rows) => moved(rows, -OLD_DAYS * DAY_MS) as Row[],
    ),
  );
  return states;
}
