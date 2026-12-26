// Each kit's rules, as absolute paths so whoever reads them finds them wherever
// the core is installed: its page (rules/<kit>/KIT.md), which an agent is
// given whole, then its known traps (lessons.md) and what every product shares.
// A kit an app brings lists files of its own; the first is its page.
//
// The libraries a kit names for each job are the tables under "## The
// libraries" and "## What many products need later" in its page, which a
// product's blueprint extends with its own "## Libraries" table. A package is
// named in a table's second column, best in backticks; without them only its
// exact name, as a word of its own, counts. `@scope/*` and `name-*` stand for
// every package that matches, and only in backticks. A product whose
// `dependencies` hold a package no table names fails the factory's checks: a
// job the kit lacks gets its row, not home-made code or an unnoticed package.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RULES = join(import.meta.dirname, "..", "rules");
const LATER = "## What many products need later";
const HEADINGS = new Set(["## The libraries", "## Libraries", LATER]);
const PACKAGE = /^(@[a-z0-9][\w.~-]*\/)?[a-z0-9*][\w.~*-]*$/;

export function rulesOf(kit: string): string[] {
  return [
    join(RULES, kit, "KIT.md"),
    join(RULES, kit, "lessons.md"),
    join(RULES, "shared", "every-product.md"),
  ];
}

// The tools a kit's page suggests for what many products need later, as that
// section says them; "" when it has none.
export function laterToolsIn(markdown: string): string {
  return sectionUnder(markdown.split("\n"), LATER).join("\n").trim();
}

// The lines under a "## " heading, up to the next one.
function sectionUnder(lines: string[], heading: string): string[] {
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return end === -1 ? rest : rest.slice(0, end);
}

// The package names, and patterns, a Markdown text's libraries table names.
export function librariesIn(markdown: string): string[] {
  const names: string[] = [];
  for (const library of libraryCells(markdown)) {
    for (const [, name] of library.matchAll(/`([^`]+)`/g))
      if (name && PACKAGE.test(name)) names.push(name);
  }
  return names;
}

// The words of the Library column outside backticks, without the punctuation
// around them; any of them may be a package's exact name. A backticked text
// is left out: a command there names no package. No word holds a `*`, so
// none is read as a family.
function plainWordsIn(markdown: string): string[] {
  return libraryCells(markdown)
    .flatMap((cell) =>
      cell.replaceAll(/`[^`]*`/g, " ").split(/[\s()[\]{},;:"'<>*!?]+/),
    )
    .map((word) => word.replace(/^[_.]+/, "").replace(/(?<![_.])[_.]+$/, ""))
    .filter((word) => word !== "");
}

// The packages none of the names covers, in the order given.
export function unlisted(
  packages: Iterable<string>,
  names: readonly string[],
): string[] {
  return [...packages].filter(
    (name) => !names.some((one) => covers(one, name)),
  );
}

// What a product's package.json depends on at run time that neither its
// kit's rules nor its own blueprint name; [] when the kit names no
// libraries (other code) or the product has no package.json.
export function unlistedPackagesOf(
  folder: string,
  rules: readonly string[],
): string[] {
  const tables = [...rules, join(folder, "BLUEPRINT.md")]
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, "utf8"));
  const names = tables.flatMap(librariesIn);
  if (names.length === 0) return [];
  return unlisted(dependenciesOf(folder), [
    ...names,
    ...tables.flatMap(plainWordsIn),
  ]);
}

function dependenciesOf(folder: string): string[] {
  try {
    const file = JSON.parse(
      readFileSync(join(folder, "package.json"), "utf8"),
    ) as { dependencies?: Record<string, string> };
    return Object.keys(file.dependencies ?? {});
  } catch {
    return [];
  }
}

function covers(pattern: string, name: string): boolean {
  if (!pattern.includes("*")) return pattern === name;
  const [before = "", after = ""] = pattern.split("*");
  return name.startsWith(before) && name.endsWith(after);
}

function libraryCells(markdown: string): string[] {
  return tableRows(markdown).map((row) => row.split("|")[2] ?? "");
}

// The rows of the first table under each libraries heading, without its header
// and its separator.
function tableRows(markdown: string): string[] {
  const lines = markdown.split("\n");
  return [...HEADINGS].flatMap((heading) => {
    const rows: string[] = [];
    for (const line of sectionUnder(lines, heading)) {
      if (line.startsWith("|")) rows.push(line);
      else if (rows.length > 0) break;
    }
    return rows.slice(2);
  });
}
