import { getTableColumns } from "drizzle-orm";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import {
  nameOf,
  type Row,
  type Situation,
} from "../src/database/situations.js";

// What keeps a made-up situation (prototype-world/) from fitting the
// database: kept true to the schema by test/prototype-world.spec.ts, and
// written into the test database by test/prototype-world.integration.spec.ts.

const missing = (value: unknown) => value === null || value === undefined;

function rowProblems(table: PgTable, rows: Row[]): string[] {
  const name = nameOf(table);
  const columns = Object.values(getTableColumns(table));
  const known = new Set(columns.map((column) => column.name));
  const required = columns.filter(
    (column) => column.notNull && !column.hasDefault,
  );
  return rows.flatMap((row, index) => [
    ...Object.keys(row)
      .filter((column) => !known.has(column))
      .map((column) => `${name}[${index}] has no column ${column}`),
    ...required
      .filter((column) => missing(row[column.name]))
      .map((column) => `${name}[${index}] needs ${column.name}`),
  ]);
}

function referenceProblems(table: PgTable, tables: Situation["tables"]) {
  const name = nameOf(table);
  return getTableConfig(table).foreignKeys.flatMap((key) => {
    const { columns, foreignTable, foreignColumns } = key.reference();
    const target = nameOf(foreignTable);
    const there = new Set(
      (tables[target] ?? []).map((row) =>
        JSON.stringify(foreignColumns.map((column) => row[column.name])),
      ),
    );
    return (tables[name] ?? []).flatMap((row, index) => {
      const values = columns.map((column) => row[column.name]);
      if (values.some(missing)) return [];
      return there.has(JSON.stringify(values))
        ? []
        : [`${name}[${index}] points at a row ${target} does not have`];
    });
  });
}

/**
 * What keeps a situation from fitting the database: a table missing or one the
 * database does not have, a column it does not have, a required value left
 * out, a reference to a row that is not there.
 */
export function problemsIn(situation: Situation, tables: PgTable[]): string[] {
  const names = new Set(tables.map(nameOf));
  return [
    ...[...names]
      .filter((name) => !(name in situation.tables))
      .map((name) => `there is no table ${name}`),
    ...Object.keys(situation.tables)
      .filter((name) => !names.has(name))
      .map((name) => `the database has no table ${name}`),
    ...tables.flatMap((table) =>
      rowProblems(table, situation.tables[nameOf(table)] ?? []),
    ),
    ...tables.flatMap((table) => referenceProblems(table, situation.tables)),
  ];
}
