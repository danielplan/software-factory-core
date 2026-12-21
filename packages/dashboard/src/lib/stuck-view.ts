// What a stuck card says on the Factory page: why the builder stopped, in
// one plain line, and for how long. Kept apart from the page so it is
// checked on its own.

import type { TFunction } from "i18next";
import type { FactoryView } from "../api/schemas/factory.ts";
import { ENGLISH } from "../i18n/messages.ts";

export type Stuck = FactoryView["stuck"][number];

const LONGEST = 220;

// The first paragraph of a comment, on one line.
const firstLine = (text: string): string =>
  text
    .split(/\n\s*\n/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .find(Boolean) ?? "";

// Why the builder stopped, in one line: its question, or that it gave up.
export function reasonOf(stuck: Stuck, m: TFunction = ENGLISH): string {
  if (stuck.note === "checks-failed") return m("builder.why.checksFailed");
  // A failure says what happened when it knows: the generic line only
  // stands in when the builder left no words.
  if (stuck.note === "failed" && !firstLine(stuck.text))
    return m("builder.why.failed");
  if (stuck.note === "out-of-sessions") return m("builder.why.outOfSessions");
  if (stuck.note === "by-hand" && stuck.heldIn)
    return m("builder.why.byHand", { folder: stuck.heldIn.folder });
  if (stuck.ask) return m("builder.why.asks", { question: stuck.ask.question });
  const first = firstLine(stuck.text);
  if (!first) return m("builder.why.stopped");
  return first.length > LONGEST ? `${first.slice(0, LONGEST - 1)}…` : first;
}

// The three kinds of stop, as the Factory page tells them apart: the builder
// asks the owner (needs-you), the factory itself failed (factory-problem), or
// the builder gave up (could-not-finish).
export type StuckKind =
  | "needs-you"
  | "factory-problem"
  | "could-not-finish"
  | "paused";

export function kindOf(stuck: Stuck): StuckKind {
  if (stuck.ask !== null) return "needs-you";
  // Out of sessions is not a failure: it only waits for Continue.
  if (stuck.note === "out-of-sessions") return "paused";
  if (stuck.note === "setup-failed") return "factory-problem";
  return "could-not-finish";
}

// The labelled lines of a stop ("Done: ...", "Missing: ...", "Why it
// stopped: ...") and the words before them.
export function partsOf(text: string): {
  lead: string;
  lines: Record<string, string>;
} {
  const lines: Record<string, string> = {};
  const rest: string[] = [];
  for (const line of text.split("\n")) {
    const found = /^(Done|Missing|Why it stopped|What it tried|What it did instead):\s*(.+)$/.exec(
      line.trim(),
    );
    if (found?.[1] && found[2]) lines[found[1]] = found[2];
    else if (line.trim()) rest.push(line.trim());
  }
  return { lead: rest[0] ?? "", lines };
}

const MINUTE = 60_000;

// How long it has been stuck, in plain words.
export function stuckFor(
  since: string,
  now: Date,
  m: TFunction = ENGLISH,
): string {
  const minutes = Math.floor((now.getTime() - Date.parse(since)) / MINUTE);
  if (!Number.isFinite(minutes) || minutes < 1)
    return m("builder.since.justNow");
  if (minutes < 60) return m("builder.since.minutes", { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return m("builder.since.hours", { n: hours });
  return m("builder.since.days", { count: Math.floor(hours / 24) });
}
