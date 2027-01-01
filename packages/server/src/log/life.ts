// Kobble's own life in its log: that it started, why it stopped or starts
// again, and, at the next start, that one ended without saying why (killed, a
// crash) or that the computer was switched off. While one runs, a small file
// in the log's folder says so, and is touched every minute; a start that finds
// one whose process is gone knows that Kobble did not end by itself.

import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { uptime } from "node:os";
import { join } from "node:path";

import {
  clearDeadSessions,
  currentRun,
  type LogLine,
  logEvent,
  logFolderIn,
  logOpen,
  openLog,
  readLog,
} from "@software-factory/core";

export type KobbleEnd = {
  at: string;
  cause: "stopped" | "restarted" | "crashed" | "switched-off" | "unknown";
  why: string;
};

const UNSAID = "Kobble ended without saying why";
const SWITCHED_OFF = "The computer was switched off or restarted";
const ALIVE_EVERY_MS = 60_000;

const aliveIn = (home: string) => join(logFolderIn(home), "alive");
const markerOf = (home: string, run: string) => join(aliveIn(home), run);

let living: {
  home: string;
  unknown: string | null;
  beat: NodeJS.Timeout;
} | null = null;

// Opens the log (if the command did not) and writes that Kobble started,
// once for the process; before that, what it finds left of starts that
// ended without a word.
export function startLife(home: string, why: string): void {
  if (living) return;
  if (!logOpen()) openLog({ home });
  const unknown = sayUnknown(home);
  living = { home, unknown, beat: keepAlive(markerOf(home, currentRun())) };
  try {
    mkdirSync(aliveIn(home), { recursive: true });
    writeFileSync(markerOf(home, currentRun()), String(process.pid));
  } catch (error) {
    logEvent({
      what: "passed-over",
      why: `Kobble cannot note that it runs: ${String(error)}`,
    });
  }
  logEvent({ what: "kobble.started", why });
  // What the agents of a Kobble that ended without stopping them left.
  void clearDeadSessions();
}

// Kobble is about to end by itself, and why. Said once.
export function endLife(
  what: "kobble.stopped" | "kobble.restarting",
  why: string,
): void {
  if (!living) return;
  logEvent({ what, why });
  clearInterval(living.beat);
  rmSync(markerOf(living.home, currentRun()), { force: true });
  living = null;
}

// The file's time is Kobble's last sign of life.
function keepAlive(file: string): NodeJS.Timeout {
  let said = false;
  const beat = setInterval(() => {
    try {
      utimesSync(file, new Date(), new Date());
      said = false;
    } catch (error) {
      if (!said)
        logEvent({
          what: "passed-over",
          why: `Kobble cannot note that it still runs: ${String(error)}`,
        });
      said = true;
    }
  }, ALIVE_EVERY_MS);
  return beat.unref();
}

// What is known of an end without a reason that this start of Kobble found,
// if it found one. A switched-off computer is none.
export const endedUnknown = (): string | null => living?.unknown ?? null;

// Whether the start of Kobble with this id still runs.
export function isRunning(home: string, run: string): boolean {
  if (run === currentRun()) return true;
  const file = markerOf(home, run);
  const written = statSync(file, { throwIfNoEntry: false });
  if (!written || written.mtimeMs < Date.now() - uptime() * 1000) return false;
  return processRuns(Number(readFileSync(file, "utf8")));
}

function processRuns(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Another user's program answers "not allowed": it runs.
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

const CAUSES: Partial<Record<LogLine["what"], KobbleEnd["cause"]>> = {
  "kobble.stopped": "stopped",
  "kobble.restarting": "restarted",
  "kobble.crashed": "crashed",
};

// How the start of Kobble with this id ended, from the log alone. `seen`
// is the last moment something else knows it was there.
export function endOf(
  home: string,
  run: string | undefined,
  seen: string,
): KobbleEnd {
  const lines = run ? readLog(home, { run, limit: 1000 }) : [];
  const said = lines.findLast((line) => CAUSES[line.what]);
  if (said)
    return {
      at: said.at,
      cause: CAUSES[said.what] ?? "unknown",
      why: said.why,
    };
  // What the next start wrote about it is no sign of its life, but holds one.
  const noted = lines.findLast((line) => NOTES.has(line.what));
  const own = lines.findLast((line) => !NOTES.has(line.what));
  const at = latest(seen, own?.at, noted?.seen);
  return noted?.what === "kobble.switched-off"
    ? { at, cause: "switched-off", why: SWITCHED_OFF }
    : { at, cause: "unknown", why: UNSAID };
}

const NOTES = new Set<LogLine["what"]>([
  "kobble.ended-unknown",
  "kobble.switched-off",
]);

const latest = (first: string, ...others: (string | undefined)[]): string =>
  others.reduce<string>(
    (found, one) => (one && one > found ? one : found),
    first,
  );

// Notes each start whose process is gone and whose log holds no reason, and
// says what is known of the last one that is not explained.
function sayUnknown(home: string): string | null {
  let found: string | null = null;
  for (const run of markers(home)) {
    if (isRunning(home, run)) continue;
    const file = markerOf(home, run);
    const alive = statSync(file, { throwIfNoEntry: false })?.mtime;
    const end = endOf(home, run, alive?.toISOString() ?? "");
    if (end.cause === "unknown" || end.cause === "crashed")
      found = noteEnd(home, run, end) ?? found;
    rmSync(file, { force: true });
  }
  return found;
}

// Writes what can still be known of one end. Without a crash line, a computer
// that started after the last sign of life was switched off or restarted.
function noteEnd(home: string, run: string, end: KobbleEnd): string | null {
  const last = end.at ? `, last heard of at ${end.at}` : "";
  const seen = end.at || undefined;
  const restarted = Date.parse(end.at) < Date.now() - uptime() * 1000;
  if (end.cause === "unknown" && restarted) {
    logEvent(
      { what: "kobble.switched-off", why: `${SWITCHED_OFF}${last}`, seen },
      run,
    );
    return null;
  }
  const known = [
    end.cause === "crashed"
      ? end.why
      : "the computer has not started again since",
    readLog(home, { run, limit: 1000 }).findLast(
      (line) => line.what === "kobble.told-to-stop",
    )?.why,
  ]
    .filter(Boolean)
    .join("; ");
  logEvent(
    {
      what: "kobble.ended-unknown",
      why: `${UNSAID} (${known})${last}`,
      seen,
    },
    run,
  );
  return known;
}

function markers(home: string): string[] {
  try {
    return readdirSync(aliveIn(home));
  } catch {
    // None yet.
    return [];
  }
}
