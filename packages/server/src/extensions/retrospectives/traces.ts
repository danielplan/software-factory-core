// What a retrospective reads: the builder's finished runs on this computer
// (build-runs.json, next to its working copies), the Claude Code sessions
// it ran in those copies while each run lasted (Claude Code keeps every
// session as a JSONL file under ~/.claude/projects, in a folder named after
// the copy), and when the computer slept. Each run becomes a short digest:
// its steps, the commands that took long, the errors, what was done again
// and again, and its last words. The kobold reads only the digest.

import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";

// A run as the builder keeps it (factory/builder/build-runs.ts).
export type Run = {
  card: number;
  started: string;
  ended: string | null;
  steps: { step: string; outcome: string; at: string; note: string | null }[];
};

// A stretch the computer slept, as ISO times.
export type Slept = { from: string; to: string };

// One call of a tool in a session.
type Call = {
  tool: string;
  what: string;
  started: number;
  ms: number | null;
  error: string | null;
};

const LONG_MS = 2 * 60_000;
const AGAIN = 3;
const SHORT = 160;
const MOST_ERRORS = 8;
const MOST_LONG = 6;
const MOST_SESSION = 4_000;
const OPENS_A_PAGE = /browser_(navigate|tabs)$/;
// A session is in a run when it began while the run lasted; one may begin
// this much after the run ended (the clocks of the builder and Claude Code).
const ROOM_MS = 5 * 60_000;

// The copies the builder works in sit beside the project.
export const copiesOf = (project: string) =>
  join(dirname(project), `${basename(project)}-factory-copies`);

export function readRuns(copies: string): Run[] {
  const file = join(copies, "build-runs.json");
  if (!existsSync(file)) return [];
  try {
    const read = JSON.parse(readFileSync(file, "utf8")) as { runs?: unknown };
    return Array.isArray(read.runs) ? (read.runs as Run[]) : [];
  } catch {
    return [];
  }
}

export const runKey = (run: Run) => `${String(run.card)}@${run.started}`;

// Where Claude Code keeps the sessions it ran in a folder: its path with
// every other sign than a letter or digit turned into a dash.
export const sessionsFolderOf = (folder: string, claudeHome: string) =>
  join(claudeHome, "projects", folder.replace(/[^a-zA-Z0-9]/g, "-"));

export function claudeHome(): string {
  return process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
}

// The session folders of every copy the builder works or worked in: the
// folders there now, and each run's card's (`card-7`), whose copy goes once
// the card is built; by the copy's path as given and as it really is.
export function sessionFolders(copies: string, home: string): string[] {
  if (!existsSync(copies)) return [];
  const real = realpathSync(copies);
  const names = [
    ...readdirSync(copies),
    ...readRuns(copies).map((run) => `card-${String(run.card)}`),
  ];
  const paths = names.flatMap((name) => [join(copies, name), join(real, name)]);
  return [...new Set(paths.map((path) => sessionsFolderOf(path, home)))].filter(
    (path) => existsSync(path),
  );
}

// The session files of the run: begun while it lasted, and begun on the
// card's branch (cards.ts branchOf). A session counts by where it began: its
// first line's time (the run opens before any of its sessions, so one that
// began earlier is the card before it in the copy, however late it ended) and
// the branch on its first line that names one (a later switch to this card's
// branch does not pull it in). A session on another branch (a card in another
// copy at the same time) is not this run's; one naming none goes by time.
export function sessionsOf(run: Run, folders: string[], now: number): string[] {
  const from = Date.parse(run.started);
  const to = (run.ended ? Date.parse(run.ended) : now) + ROOM_MS;
  const branch = `factory/issue-${String(run.card)}`;
  return folders.flatMap((folder) =>
    readdirSync(folder)
      .filter((name) => name.endsWith(".jsonl"))
      .map((name) => join(folder, name))
      .filter((file) => {
        const entries = readFileSync(file, "utf8").split("\n").map(parsed);
        const began =
          entries.map(timeOf).find((at) => at !== null) ??
          statSync(file).mtimeMs;
        if (began < from || began > to) return false;
        const first = entries.find((e) => e?.gitBranch)?.gitBranch;
        return first === undefined || first === branch;
      }),
  );
}

type Entry = {
  type?: string;
  timestamp?: string;
  gitBranch?: string;
  message?: { content?: unknown };
};

type Part = {
  type?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  is_error?: boolean;
  content?: unknown;
  text?: string;
};

function parsed(line: string): Entry | null {
  if (!line.trim()) return null;
  try {
    return JSON.parse(line) as Entry;
  } catch {
    return null;
  }
}

function timeOf(entry: Entry | null): number | null {
  if (!entry?.timestamp) return null;
  const at = Date.parse(entry.timestamp);
  return Number.isNaN(at) ? null : at;
}

const partsOf = (entry: Entry): Part[] =>
  Array.isArray(entry.message?.content)
    ? (entry.message.content as Part[])
    : [];

const short = (text: string, most = SHORT) => {
  const one = text.replace(/\s+/g, " ").trim();
  return one.length > most ? `${one.slice(0, most - 1)}…` : one;
};

// What a call was about, in a few words: the command, the file, the skill.
function whatOf(part: Part): string {
  const input = part.input ?? {};
  const first = ["command", "file_path", "skill", "pattern", "url", "prompt"]
    .map((key) => input[key])
    .find((value) => typeof value === "string");
  return short(typeof first === "string" ? first : JSON.stringify(input));
}

function resultText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content))
    return content
      .map((one) =>
        typeof one === "object" && one ? ((one as Part).text ?? "") : "",
      )
      .join(" ");
  return "";
}

type Read = {
  calls: Map<string, Call>;
  first: number | null;
  last: number | null;
  words: string;
};

// One part of an entry, taken into what is read: a call, its answer, or
// words said.
function take(read: Read, entry: Entry, part: Part, at: number | null): void {
  if (part.type === "tool_use" && part.id) {
    read.calls.set(part.id, {
      tool: part.name ?? "tool",
      what: whatOf(part),
      started: at ?? 0,
      ms: null,
      error: null,
    });
    return;
  }
  if (part.type === "tool_result" && part.tool_use_id) {
    answered(read.calls.get(part.tool_use_id), part, at);
    return;
  }
  if (part.type === "text" && entry.type === "assistant" && part.text)
    read.words = part.text;
}

function answered(call: Call | undefined, part: Part, at: number | null) {
  if (!call) return;
  if (at !== null && call.started) call.ms = at - call.started;
  if (!part.is_error) return;
  // Why a page would not open is kept whole: cut off, nobody could tell
  // what refused it (#722).
  const most = OPENS_A_PAGE.test(call.tool) ? MOST_SESSION / 2 : 220;
  call.error = short(resultText(part.content), most);
}

// The calls of a session, each with how long it took and its error, and the
// session's last words.
export function readSession(text: string): {
  calls: Call[];
  first: number | null;
  last: number | null;
  words: string;
} {
  const read: Read = { calls: new Map(), first: null, last: null, words: "" };
  for (const line of text.split("\n")) {
    const entry = parsed(line);
    if (entry?.type !== "assistant" && entry?.type !== "user") continue;
    const at = timeOf(entry);
    if (at !== null) {
      read.first ??= at;
      read.last = at;
    }
    for (const part of partsOf(entry)) take(read, entry, part, at);
  }
  return { ...read, calls: [...read.calls.values()] };
}

export const minutes = (ms: number) =>
  ms < 60_000
    ? `${String(Math.round(ms / 1000))} s`
    : `${String(Math.round(ms / 60_000))} min`;

const clock = (ms: number) => new Date(ms).toISOString().slice(11, 16);

const named = (call: Call) => `${call.tool} \`${call.what}\``;

function spanOf(first: number | null, last: number | null): string {
  if (first === null || last === null) return "";
  return `, ${minutes(last - first)} (${clock(first)}–${clock(last)} UTC)`;
}

function longLines(calls: Call[]): string[] {
  return calls
    .filter((call) => (call.ms ?? 0) >= LONG_MS)
    .sort((a, b) => (b.ms ?? 0) - (a.ms ?? 0))
    .slice(0, MOST_LONG)
    .map((call) => {
      const failed = call.error ? `, then failed: ${call.error}` : "";
      const took = minutes(call.ms ?? 0);
      return `- Long: ${named(call)} took ${took} (from ${clock(call.started)} UTC)${failed}.`;
    });
}

function errorLines(calls: Call[]): string[] {
  const errors = calls.filter((call) => call.error && (call.ms ?? 0) < LONG_MS);
  const lines = errors
    .slice(0, MOST_ERRORS)
    .map((call) => `- Error: ${named(call)}: ${call.error ?? ""}`);
  if (errors.length > MOST_ERRORS)
    lines.push(`- And ${String(errors.length - MOST_ERRORS)} more errors.`);
  return lines;
}

function againLines(calls: Call[]): string[] {
  const counted = new Map<string, number>();
  for (const call of calls)
    counted.set(named(call), (counted.get(named(call)) ?? 0) + 1);
  return [...counted]
    .filter(([, count]) => count >= AGAIN)
    .map(
      ([key, count]) => `- Again and again: ${key}, ${String(count)} times.`,
    );
}

// A session in a few lines: how long, how many calls, the long ones, the
// errors, what was done again and again, and its last words.
export function sessionDigest(name: string, text: string): string {
  const { calls, first, last, words } = readSession(text);
  const lines = [
    `Session ${name}: ${String(calls.length)} tool calls${spanOf(first, last)}.`,
    ...longLines(calls),
    ...calls
      .filter((call) => call.ms === null)
      .slice(0, 3)
      .map((call) => `- Never answered: ${named(call)}.`),
    ...errorLines(calls),
    ...againLines(calls),
  ];
  if (words.trim()) lines.push(`- Last words: ${short(words, 400)}`);
  const digest = lines.join("\n");
  return digest.length > MOST_SESSION
    ? `${digest.slice(0, MOST_SESSION)}…`
    : digest;
}

// A run in a few lines, with its sessions and the computer's sleep.
export function runDigest(
  run: Run,
  sessions: { name: string; text: string }[],
  slept: Slept[],
): string {
  const took = run.ended
    ? ` (${minutes(Date.parse(run.ended) - Date.parse(run.started))})`
    : "";
  const lines = [
    `## Card #${String(run.card)}: ${run.started} to ${run.ended ?? "not ended"}${took}`,
    "Steps:",
    ...run.steps.map((step) => {
      const note = step.note ? `: ${short(step.note, 300)}` : "";
      return `- ${step.step}: ${step.outcome} at ${step.at}${note}`;
    }),
  ];
  if (slept.length > 0)
    lines.push(
      "The computer slept:",
      ...slept.map(
        (one) =>
          `- ${one.from} to ${one.to} (${minutes(Date.parse(one.to) - Date.parse(one.from))})`,
      ),
    );
  for (const session of sessions)
    lines.push("", sessionDigest(session.name, session.text));
  if (sessions.length === 0)
    lines.push("", "No Claude Code session was found for this run.");
  return lines.join("\n");
}

// The stretches the computer slept between two times, from macOS's power
// log (`pmset -g log`): from each Sleep to the next wake.
export function sleptIn(log: string, from: string, to: string): Slept[] {
  const start = Date.parse(from);
  const end = Date.parse(to);
  const found: Slept[] = [];
  let asleep: number | null = null;
  for (const line of log.split("\n")) {
    const match =
      /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2})(\d{2})\s+(Sleep|Wake|DarkWake)\s/.exec(
        line,
      );
    if (!match) continue;
    const [, day, time, hours, mins, what] = match;
    const at = Date.parse(
      `${day ?? ""}T${time ?? ""}${hours ?? ""}:${mins ?? ""}`,
    );
    if (what === "Sleep") asleep ??= at;
    else if (asleep !== null) {
      if (at >= start && asleep <= end)
        found.push({
          from: new Date(asleep).toISOString(),
          to: new Date(at).toISOString(),
        });
      asleep = null;
    }
  }
  return found;
}
