// What went wrong when a prototype's start command failed, in one line: the
// first line of what it printed that says so (an error with its name, such
// as `PluginError: Failed to resolve plugin …`, then any line with words of
// failure), not the package manager's own lines around it (`npm error code
// 1`, where its log is kept). When no line says so, the last line it
// printed. The page shows it as "Doesn't start: …"; the kobolds get it too.

import { stripVTControlCharacters } from "node:util";

// How long the line is at most, as the card shows it.
const LONGEST = 240;

// An error with its name first (TypeError: …, PluginError: …, Error: …).
const NAMED = /^(?:\[?\w+\]?\s)?\s*(?:\w+)?(?:Error|Exception)\b:?\s*\S/;

// Words that say something failed.
const FAILING =
  /\b(?:error|failed|failure|cannot|can't|could not|unable to|not found|no such file|missing|refused|denied|EADDRINUSE|ENOENT|EACCES|ECONNREFUSED|MODULE_NOT_FOUND)\b/i;

// The package manager's own lines, which name no cause.
const NOISE = [
  /^npm (?:ERR!|error) (?:code|errno|path|command|syscall|signal|cwd|workspace|location|Lifecycle script|A complete log|Failed at|This is probably|Exit status|\s*$)/i,
  /^npm (?:ERR!|error)\s*$/i,
  /complete log of this run/i,
  /^\s*at\s+\S/,
  /^ELIFECYCLE/i,
  /^error Command failed with exit code/i,
  /^\s*[─\-=*~]{3,}\s*$/,
];

function plain(line: string): string {
  return stripVTControlCharacters(line).trim();
}

function noise(line: string): boolean {
  return NOISE.some((pattern) => pattern.test(line));
}

function short(line: string): string {
  return line.length > LONGEST ? `${line.slice(0, LONGEST - 1)}…` : line;
}

// The line that says what went wrong; null when it printed nothing.
export function errorLineIn(lines: readonly string[]): string | null {
  const said = lines.map(plain).filter((line) => line !== "");
  const named = said.find((line) => NAMED.test(line) && !noise(line));
  if (named) return short(named);
  const failing = said.find((line) => FAILING.test(line) && !noise(line));
  if (failing) return short(failing);
  const last = said.findLast((line) => !noise(line)) ?? said.at(-1);
  return last === undefined ? null : short(last);
}

// A failed run: the line that says what went wrong, and the last lines.
export function failedWith(lines: string[]): {
  problem: string;
  output: string[];
} {
  const output = lines.map((line) => stripVTControlCharacters(line));
  return {
    problem: errorLineIn(output) ?? "It stopped without saying why.",
    output,
  };
}

// Why a start that was tried did not come up, for Tinker: what went wrong
// in a line, then what it printed last.
export function whyOf(lines: string[]): string {
  const { problem, output } = failedWith(lines);
  const text = output.join("\n").trim();
  return text ? `${problem}\nIt printed:\n${text}` : problem;
}

// A start command's line as the page shows it: without colours, cut short.
export function shortLine(line: string): string {
  const plain = stripVTControlCharacters(line).trim();
  return plain.length > 90 ? `${plain.slice(0, 89)}…` : plain;
}
