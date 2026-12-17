// Reading a product's code folder: its files, and what a file says it is for.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MOST_WORDS = 100;
// Code, not tests, styles or pictures.
export const CODE = /\.(tsx|jsx|ts|js|svelte|vue)$/;
export const TESTS = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\./;
const SKIPPED = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".svelte-kit",
  "coverage",
]);

// The first line of a file's opening comment, shortened.
export function firstComment(path: string): string {
  const head = readFileSync(path, "utf8").slice(0, 600).split("\n");
  const first = head.find((text) => /^\s*(\/\/|\/\*|\*|#)/.test(text));
  if (!first) return "";
  const words = first.replace(/^\s*(\/\/+|\/\*+|\*+|#+)\s*/, "").trim();
  return words.length > MOST_WORDS ? `${words.slice(0, MOST_WORDS)}…` : words;
}

// Every file under a folder, as paths in it, never inside installed
// packages, builds or git's own folder.
export function filesIn(folder: string, inside = ""): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(join(folder, inside), {
    withFileTypes: true,
  })) {
    if (SKIPPED.has(entry.name)) continue;
    const path = inside ? `${inside}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...filesIn(folder, path));
    else if (entry.isFile()) found.push(path);
  }
  return found.sort((a, b) => a.localeCompare(b));
}
