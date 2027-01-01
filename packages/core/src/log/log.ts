// Kobble's log: one file for each day on this computer, outside git, one
// line of JSON for each thing Kobble does by itself: when, which version,
// which project and card, what, why, and how it ended. It is also written
// to the output in plain words. A line is on the disk before the next thing
// happens (the process may end right after), and a log that cannot be
// written never stops Kobble. Nothing is written until the log is opened
// (openLog): a command or a test that does not open it keeps none.

import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

import { CORE_VERSION } from "../version.ts";
import { blanked } from "./blank.ts";
import { LOG_WORDS, type LogEvent } from "./events.ts";

// Only these fields: no free objects, so nothing is written by accident.
export type LogEntry = {
  what: LogEvent;
  why: string;
  project?: string;
  card?: number;
  step?: string;
  outcome?: string;
  // An agent's or a worker's exit code; null: it was ended.
  exit?: number | null;
  // The last sign of life of a start that ended without writing why.
  seen?: string;
};

export type LogLine = LogEntry & {
  at: string;
  version: string;
  // Which start of Kobble wrote it (or is meant, for one written after it).
  run: string;
};

export const LOG_DAYS = 30;
export const DAY_BYTES = 10 * 1024 ** 2;
export const TOTAL_BYTES = 50 * 1024 ** 2;

type Open = {
  folder: string;
  print: ((line: string) => void) | null;
  now: () => Date;
  day: string;
  failed: boolean;
};

let open: Open | null = null;
let run = `${String(process.pid)}-${String(Date.now())}`;

export const logFolderIn = (home: string): string => join(home, "logs");

export function openLog(options: {
  home: string;
  print?: (line: string) => void;
  // This start's id, when a supervisor gave one.
  run?: string;
  now?: () => Date;
}): void {
  if (options.run) run = options.run;
  open = {
    folder: logFolderIn(options.home),
    print: options.print ?? null,
    now: options.now ?? (() => new Date()),
    day: "",
    failed: false,
  };
}

export function closeLog(): void {
  open = null;
}

export const logOpen = (): boolean => open !== null;
export const currentRun = (): string => run;

// Writes one event. `of` is the start it is about, when another one's.
export function logEvent(entry: LogEntry, of: string = run): void {
  if (!open) return;
  const at = open.now();
  const line: LogLine = {
    at: at.toISOString(),
    version: CORE_VERSION,
    what: entry.what,
    why: blanked(entry.why),
    ...(entry.project ? { project: blanked(entry.project) } : {}),
    ...(entry.card === undefined ? {} : { card: entry.card }),
    ...(entry.step ? { step: blanked(entry.step) } : {}),
    ...(entry.outcome ? { outcome: blanked(entry.outcome) } : {}),
    ...(entry.exit === undefined ? {} : { exit: entry.exit }),
    ...(entry.seen ? { seen: entry.seen } : {}),
    run: of,
  };
  open.print?.(plainLine(line));
  write(open, line, at);
}

export function plainLine(line: LogLine): string {
  const where = [
    line.project,
    line.card === undefined ? undefined : `#${String(line.card)}`,
    line.step,
  ].filter(Boolean);
  const how = [
    line.outcome,
    line.exit === undefined ? undefined : exitWords(line.exit),
  ].filter(Boolean);
  return [
    `${line.at.slice(0, 19).replace("T", " ")}Z ${LOG_WORDS[line.what]}`,
    where.length > 0 ? ` (${where.join(" ")})` : "",
    `: ${line.why}`,
    how.length > 0 ? ` [${how.join(", ")}]` : "",
  ].join("");
}

const exitWords = (code: number | null): string =>
  code === null ? "ended by Kobble or a signal" : `exit code ${String(code)}`;

// Which project and card a folder an agent or a job works in belongs to.
export function whereOf(folder: string): { project: string; card?: number } {
  const name = basename(folder);
  const copy = /^card-(\d+)$/.exec(name)?.[1];
  const of = basename(dirname(folder));
  if (copy && of.endsWith("-factory-copies"))
    return { project: of.replace(/-factory-copies$/, ""), card: Number(copy) };
  return { project: name };
}

function write(log: Open, line: LogLine, at: Date): void {
  try {
    const day = line.at.slice(0, 10);
    const file = join(log.folder, `${day}.jsonl`);
    if (log.day !== day) {
      mkdirSync(log.folder, { recursive: true });
      tidyLog(log.folder, at);
      log.day = day;
    }
    if (sizeOf(file) >= DAY_BYTES) return;
    appendFileSync(file, `${JSON.stringify(line)}\n`, { mode: 0o600 });
    log.failed = false;
  } catch (error) {
    // A full disk or a folder that cannot be written: said once, and Kobble
    // goes on.
    log.day = "";
    if (!log.failed)
      process.stderr.write(
        `Kobble cannot write its log, and goes on: ${blanked(String(error))}\n`,
      );
    log.failed = true;
  }
}

function sizeOf(file: string): number {
  return statSync(file, { throwIfNoEntry: false })?.size ?? 0;
}

// Days older than a month go, and the oldest first while all of them
// together are too large.
export function tidyLog(folder: string, now: Date): void {
  const oldest = new Date(now.getTime() - LOG_DAYS * 24 * 60 * 60_000)
    .toISOString()
    .slice(0, 10);
  const days = dayFiles(folder);
  let total = days.reduce((sum, name) => sum + sizeOf(join(folder, name)), 0);
  for (const name of days) {
    const tooOld = name.slice(0, 10) < oldest;
    if (!tooOld && total <= TOTAL_BYTES) break;
    total -= sizeOf(join(folder, name));
    rmSync(join(folder, name), { force: true });
  }
}

// The log's day files, oldest first.
export function dayFiles(folder: string): string[] {
  try {
    return readdirSync(folder)
      .filter((name) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(name))
      .sort((a, b) => a.localeCompare(b));
  } catch {
    // No log folder yet: no days.
    return [];
  }
}
