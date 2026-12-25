// The small edits migrations make to a factory's own files.

import { existsSync, readFileSync, writeFileSync } from "node:fs";

import type { Migrated } from "./migrations.ts";

export function joined(...all: Migrated[]): Migrated {
  return {
    done: all.flatMap((m) => m.done),
    left: all.flatMap((m) => m.left),
  };
}

// Replaces the old words in a file; when they are not there (the owner
// changed them) and the new ones are not either, says what to change.
export function replacedOrLeft(
  file: string,
  old: string,
  text: string,
  left: string,
  said: string,
): Migrated {
  if (!existsSync(file)) return nothing();
  const read = readFileSync(file, "utf8");
  if (read.includes(text)) return nothing();
  if (!read.includes(old)) return { done: [], left: [left] };
  writeFileSync(file, read.replace(old, text));
  return { done: [said], left: [] };
}

// Adds text after a sentence of a file, once.
export function addAfter(
  file: string,
  after: string,
  mark: string,
  text: string,
): Migrated {
  if (!existsSync(file)) return nothing();
  const read = readFileSync(file, "utf8");
  if (read.includes(mark)) return nothing();
  if (!read.includes(after))
    return {
      done: [],
      left: [`Add to factory/AGENTS.md:${text}`],
    };
  writeFileSync(file, read.replace(after, after + text));
  return { done: ["Named the board's cards in factory/AGENTS.md."], left: [] };
}

// Replaces what the pattern finds in a file, if anything.
export function replaceIn(
  file: string,
  pattern: RegExp,
  text: string,
  said: string,
): Migrated {
  if (!existsSync(file)) return nothing();
  const read = readFileSync(file, "utf8");
  const changed = read.replace(pattern, text);
  if (changed === read) return nothing();
  writeFileSync(file, changed);
  return { done: [said], left: [] };
}

export function nothing(): Migrated {
  return { done: [], left: [] };
}
