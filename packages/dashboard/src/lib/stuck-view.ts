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

// The four kinds of stop: the builder needs the owner's answer, the factory
// itself failed, the builder really gave up, or it only ran out of sessions
// (paused: it did not fail).
export type StuckKind = "needs-you" | "factory-problem" | "gave-up" | "paused";

export function kindOf(stuck: Stuck): StuckKind {
  // By the note, not the finish: sessions that added nothing also end with
  // `continue`, and those did fail.
  if (stuck.note === "out-of-sessions") return "paused";
  if (
    stuck.note === "setup-failed" ||
    stuck.finish?.result === "factory_problem"
  )
    return "factory-problem";
  if (stuck.ask !== null) return "needs-you";
  return "gave-up";
}

// Whether this stop's problem went to Kobble: only then does the card say so.
export function reported({ finish }: Stuck): boolean {
  return finish?.result === "factory_problem" && Boolean(finish.sent);
}

// The count under the list's heading: a paused card did not fail, so it is
// counted apart from the cards the builder could not finish.
export function tallyOf(shown: Stuck[]) {
  const paused = shown.filter((one) => kindOf(one) === "paused").length;
  return { unfinished: shown.length - paused, paused };
}

// What the builder's finish says, in one line; none without one.
function finishReason(stuck: Stuck, m: TFunction): string | null {
  const { finish } = stuck;
  if (finish?.result === "needs_you")
    return m("builder.why.willNotGuess", { question: finish.question });
  if (finish?.result === "factory_problem")
    return m("builder.why.problem", {
      failed: finish.failed,
      instead: finish.instead,
    });
  if (finish?.result === "continue" && stuck.note === "failed")
    return m("builder.why.stalled");
  return finish?.result === "gave_up" ? finish.why : null;
}

// Why the builder stopped, in one line: its question, or that it gave up.
export function reasonOf(stuck: Stuck, m: TFunction = ENGLISH): string {
  const said = finishReason(stuck, m);
  if (said !== null) return said;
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
