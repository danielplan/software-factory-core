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

const STOP_LINE = /^[ \t>*_-]*(stopped|next):/i;

// The lines from the first `Stopped:` or `Next:` one on; none without one.
const fromStopLine = (paragraph: string): string => {
  const lines = paragraph.split("\n");
  const at = lines.findIndex((line) => STOP_LINE.test(line));
  return at === -1 ? "" : lines.slice(at).join("\n");
};

// The two lines a stopped step says (stop-reason.ts on the server), wherever
// the agent wrote them before its last notes; none without both.
const stopLines = (text: string): string => {
  const [said = ""] = text.split("**Its last notes:**");
  const found = said
    .split(/\n\s*\n/)
    .map(fromStopLine)
    .filter(Boolean)
    .join("\n");
  const both = ["stopped", "next"].every((word) =>
    new RegExp(`^[ \\t>*_-]*${word}:`, "im").test(found),
  );
  return both ? found : "";
};

// What a stopped card shows of its comment: why it stopped and what is next,
// else its first paragraph.
export const saidOf = (text: string): string =>
  stopLines(text) || (text.split("\n\n")[0] ?? "");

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
  const stop = stopLines(stuck.text);
  if (stop) return stop.replace(/\s+/g, " ").trim();
  const first = firstLine(stuck.text);
  if (!first) return m("builder.why.stopped");
  return first.length > LONGEST ? `${first.slice(0, LONGEST - 1)}…` : first;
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
