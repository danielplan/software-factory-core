// The general world: the states every product's screens can be in, made from
// a few rows written in the product's own tables (the "everyday" state). A
// product with no world of its own gets one this way, whatever it is: empty,
// a first visit, busy, very long values, a failing service, a slow load and
// an old record. Pure on purpose, so the rules are covered by tests; the
// exploration keeps the states (states.json), the world starts from one.

import { z } from "zod";

import { DAY_MS, moved } from "./move-times.ts";
import { type Situation, situationSchema } from "./world.ts";

export type { Situation } from "./world.ts";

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
  grows?: string[];
};

const BUSY_ROWS = 200;
const SLOW_MS = 6000;
const OLD_DAYS = 400;

const LONG_TEXT = [
  "and then a great deal more text that goes on well past the end of the line,",
  "the way names, notes and messages sometimes do, until it has to wrap",
  "or be cut off somewhere, together with Pneumonoultramicroscopicsilicovolcanoconiosis",
  "and a_path/that/never/breaks/anywhere/because/it/has/no/spaces/in/it/at/all.txt",
].join(" ");

// The last word of a column's name when its values are not free text: ids,
// times, links, a fixed list of words. Those stay as they are in the very
// long state.
const NOT_TEXT = new Set(
  [
    "id,ids,at,on,date,time,url,uri,link,email,phone,status,state,kind,type",
    "role,currency,lang,language,locale,country,code,key,slug",
  ]
    .join(",")
    .split(","),
);

type Row = Record<string, unknown>;
type Tables = Situation["tables"];

// What each state does to the base's tables: the growing ones, or every one.
type Make = (base: WorldBase) => Tables;

const growing = (base: WorldBase) => base.grows ?? Object.keys(base.tables);

function mapTables(
  base: WorldBase,
  tables: string[],
  change: (rows: Row[]) => Row[],
): Tables {
  return Object.fromEntries(
    Object.entries(base.tables).map(([table, rows]) => [
      table,
      tables.includes(table) ? change(rows) : rows,
    ]),
  );
}

const mapGrowing = (base: WorldBase, change: (rows: Row[]) => Row[]) =>
  mapTables(base, growing(base), change);

const mapAll = (base: WorldBase, change: (rows: Row[]) => Row[]) =>
  mapTables(base, Object.keys(base.tables), change);

// The rows repeated up to the busy count, each repeat with an id of its own.
function busy(rows: Row[]): Row[] {
  if (rows.length === 0) return rows;
  return Array.from({ length: BUSY_ROWS }, (_, at) => {
    const row = rows[at % rows.length] ?? {};
    if (at < rows.length || !("id" in row)) return row;
    return { ...row, id: `${String(row.id)}-${String(at + 1)}` };
  });
}

function isText(column: string, value: unknown): value is string {
  if (typeof value !== "string" || value.trim() === "") return false;
  const last = column
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .split("_")
    .at(-1)
    ?.toLowerCase();
  // A time or a date is not text either.
  return !NOT_TEXT.has(last ?? "") && moved(value, DAY_MS) === value;
}

function stretch(row: Row): Row {
  return Object.fromEntries(
    Object.entries(row).map(([column, value]) => [
      column,
      isText(column, value) ? `${value} ${LONG_TEXT}` : value,
    ]),
  );
}

type Definition = {
  key: string;
  name: string;
  about: string;
  tables: Make;
  flags?: Pick<Situation, "failing" | "slow_ms">;
};

// The general states after the everyday one, in the order the switch shows.
const DEFINITIONS: Definition[] = [
  {
    key: "empty",
    name: "Empty",
    about: "No data at all yet.",
    tables: (base) => mapAll(base, () => []),
  },
  {
    key: "first-visit",
    name: "First visit",
    about:
      "Signed in for the first time: what is there from the start, nothing of one's own yet.",
    tables: (base) => mapGrowing(base, () => []),
  },
  {
    key: "busy",
    name: `Busy: ${String(BUSY_ROWS)} rows`,
    about: `Every table that fills with use holds ${String(BUSY_ROWS)} rows.`,
    tables: (base) => mapGrowing(base, busy),
  },
  {
    key: "long-values",
    name: "Very long values",
    about: "Names, notes and messages that run far past the end of the line.",
    tables: (base) => mapAll(base, (rows) => rows.map(stretch)),
  },
  {
    key: "service-failing",
    name: "Service failing",
    about:
      "The service behind the screens does not answer: the problem screen.",
    tables: (base) => base.tables,
    flags: { failing: true },
  },
  {
    key: "slow-load",
    name: "Slow load",
    about: `The service takes ${String(SLOW_MS / 1000)} seconds to answer: the loading screen.`,
    tables: (base) => base.tables,
    flags: { slow_ms: SLOW_MS },
  },
  {
    key: "old-record",
    name: "Old record",
    about: "What was made is more than a year old.",
    tables: (base) =>
      mapGrowing(base, (rows) => moved(rows, -OLD_DAYS * DAY_MS) as Row[]),
  },
];

// The keys of the general states after the everyday one: what the kobold
// can offer.
export const GENERAL_KEYS = DEFINITIONS.map(({ key }) => key);

// The states, the everyday one first, each started at `now` (its times are
// written for that moment). A state that would show the same as one before
// it (a first visit when everything grows, every state of a world with no
// rows) is left out: one is enough. `offer` names the general states to
// make beside the everyday one (a change that handles only some of them
// offers only those); without it, all of them.
export function generalStates(
  base: WorldBase,
  now: Date,
  offer?: readonly string[],
): States {
  const clock = now.toISOString();
  const states: States = {};
  const seen = new Set<string>();
  const everyday: Definition = {
    key: "everyday",
    name: "An everyday day",
    about: "A few made-up rows, as the screens usually show them.",
    tables: (given) => given.tables,
  };
  for (const { key, name, about, tables, flags } of [
    everyday,
    ...DEFINITIONS.filter(({ key }) => !offer || offer.includes(key)),
  ]) {
    const made = tables(base);
    const same = JSON.stringify([made, flags ?? null]);
    if (seen.has(same)) continue;
    seen.add(same);
    states[key] = {
      name,
      about,
      clock,
      signed_in: { ...base.signed_in },
      tables: made,
      ...flags,
    };
  }
  return states;
}
