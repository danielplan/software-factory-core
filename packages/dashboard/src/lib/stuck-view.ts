// What a stuck card says on the Factory page: why the builder stopped, in
// one plain line, and for how long. Kept apart from the page so it is
// checked on its own.

import type { TFunction } from "i18next";
import type { FactoryView } from "../api/schemas/factory.ts";
import { ENGLISH } from "../i18n/messages.ts";
import { haltTitle } from "./halt-words.ts";

export type Stuck = FactoryView["stuck"][number];

const LONGEST = 220;

// The note of a card that waits on a question without being stuck.
export const QUESTION = "question";

// The first paragraph of a comment, on one line.
const firstLine = (text: string): string =>
  text
    .split(/\n\s*\n/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .find(Boolean) ?? "";

// Why a card waits for the owner: a decision of theirs, something only they
// can give (a key, a login), the same thing that could not be done, or the
// sessions used up, or a problem only Kobble can fix, held before it was
// built. A card stopped before the kinds says so from whether it asks a
// question.
export type StuckKind = "decide" | "need" | "cant" | "sessions" | "kobbles";

// The problem of a card held as Kobble's; none for any other card.
export function heldForKobble({ finish }: Stuck) {
  return finish?.result === "factory_problem" && finish.held ? finish : null;
}

export function kindOf(stuck: Stuck): StuckKind {
  if (heldForKobble(stuck)) return "kobbles";
  if (stuck.note === "out-of-sessions") return "sessions";
  // A branch open by hand is only a person's to free.
  if (stuck.note === "by-hand") return "need";
  if (stuck.ask?.kind) return stuck.ask.kind;
  // Asked in plain words: there is nothing to try again.
  if (stuck.note === QUESTION) return "decide";
  return stuck.ask && stuck.finish?.result !== "factory_problem"
    ? "decide"
    : "cant";
}

// The ask as the page shows it: a card a newer decision overtook has its
// ready answers in the reader's language.
export function shownAsk(ask: Stuck["ask"], m: TFunction): Stuck["ask"] {
  if (!ask?.overtaken) return ask;
  const words = (key: string) =>
    key === "match"
      ? {
          answer: m("builder.overtaken.match"),
          means: m("builder.overtaken.matchMeans"),
        }
      : {
          answer: m("builder.overtaken.written"),
          means: m("builder.overtaken.writtenMeans"),
        };
  return {
    ...ask,
    answers: ask.answers.map((one) => ({ ...one, ...words(one.key) })),
  };
}

// Whether this stop's problem went to Kobble: only then does the card say so.
export function reported({ finish }: Stuck): boolean {
  return finish?.result === "factory_problem" && Boolean(finish.sent);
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

const STOP_LINE = /^[ \t>*_-]*(stopped|next):/i;

// The lines from the first `Stopped:` or `Next:` one on; none without one.
const fromStopLine = (paragraph: string): string => {
  const lines = paragraph.split("\n");
  const at = lines.findIndex((line) => STOP_LINE.test(line));
  return at === -1 ? "" : lines.slice(at).join("\n");
};

// The two lines a stopped step wrote before every step ended with a typed
// finish, still on older cards, wherever the agent wrote them before its last notes; none without both.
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

// What the comment itself says, in one line.
function commentReason(text: string, m: TFunction): string {
  const stop = stopLines(text);
  if (stop) return stop.replace(/\s+/g, " ").trim();
  const first = firstLine(text);
  if (!first) return m("builder.why.stopped");
  return first.length > LONGEST ? `${first.slice(0, LONGEST - 1)}…` : first;
}

// A card held before it was built; none for any other.
function heldReason(stuck: Stuck, m: TFunction): string | null {
  if (heldForKobble(stuck)) return m("builder.why.kobbles");
  return stuck.ask?.overtaken ? m("builder.why.overtaken") : null;
}

// Why the builder stopped, in one line: its question, or that it gave up.
export function reasonOf(stuck: Stuck, m: TFunction = ENGLISH): string {
  if (stuck.halt) return haltTitle(stuck.halt, m);
  const early = heldReason(stuck, m);
  if (early !== null) return early;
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
  return commentReason(stuck.text, m);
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
