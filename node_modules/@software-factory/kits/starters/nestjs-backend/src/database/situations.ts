import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { getTableColumns, is, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";

// The made-up world (prototype-world/): the situations the factory's
// prototypes and trial copies share, written as this database's own tables,
// one `<key>.json` per situation.

export type Row = Record<string, unknown>;

export type Situation = {
  name: string;
  about: string;
  clock: string;
  signed_in: Record<string, string>;
  tables: Record<string, Row[]>;
};

const worldFolder = join(import.meta.dirname, "..", "..", "prototype-world");

/** The situations in the folder, by key (the file's name), in key order. */
export function situationsIn(folder = worldFolder) {
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      key: basename(name, ".json"),
      situation: JSON.parse(
        readFileSync(join(folder, name), "utf8"),
      ) as Situation,
    }));
}

/** The tables a schema module exports. */
export function tablesOf(schema: Record<string, unknown>): PgTable[] {
  return Object.values(schema).filter((value): value is PgTable =>
    is(value, PgTable),
  );
}

export const nameOf = (table: PgTable) => getTableConfig(table).name;

/** The tables in an order where each comes after the tables it points at. */
export function insertOrder(tables: PgTable[]): PgTable[] {
  const ordered: PgTable[] = [];
  const place = (table: PgTable, path: Set<PgTable>) => {
    if (ordered.includes(table) || path.has(table)) return;
    path.add(table);
    for (const key of getTableConfig(table).foreignKeys) {
      const target = key.reference().foreignTable;
      if (tables.includes(target)) place(target, path);
    }
    ordered.push(table);
  };
  for (const table of tables) place(table, new Set());
  return ordered;
}

/** A row as Drizzle takes it: its keys, and dates as dates. */
export function asValues(table: PgTable, row: Row): Row {
  return Object.fromEntries(
    Object.entries(getTableColumns(table)).flatMap(([key, column]) => {
      if (!(column.name in row)) return [];
      const value = row[column.name];
      return [
        [
          key,
          column.dataType === "date" && typeof value === "string"
            ? new Date(value)
            : value,
        ],
      ];
    }),
  );
}

/** Writes a situation's rows into the database, each table after the ones it points at. */
export async function seed(
  db: Pick<NodePgDatabase, "insert">,
  situation: Situation,
  tables: PgTable[],
) {
  for (const table of insertOrder(tables)) {
    const rows = situation.tables[nameOf(table)] ?? [];
    if (rows.length > 0)
      await db.insert(table).values(rows.map((row) => asValues(table, row)));
  }
}

type Transaction = Pick<NodePgDatabase, "insert" | "execute">;

/** Empties every table and writes the situation: all of it or nothing. */
export async function replaceWith(
  db: { transaction(work: (tx: Transaction) => Promise<void>): Promise<void> },
  situation: Situation,
  tables: PgTable[],
) {
  if (tables.length === 0) return;
  await db.transaction(async (tx) => {
    const all = sql.join(
      tables.map((table) => sql`${table}`),
      sql`, `,
    );
    await tx.execute(sql`truncate table ${all} restart identity cascade`);
    await seed(tx, situation, tables);
    // Rows written with their own numbers: the next one counts on from them.
    for (const table of tables)
      for (const column of Object.values(getTableColumns(table))) {
        const quoted = `"${nameOf(table)}"`;
        if (column.dataType === "number")
          await tx.execute(
            sql`select setval(pg_get_serial_sequence(${quoted}, ${column.name}), greatest(max(${column}), 1)) from ${table}`,
          );
      }
  });
}
