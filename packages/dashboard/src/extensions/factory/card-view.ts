// What a card's panel says, worked out from the board's column and the
// factory's notes on the card: the one status line, each builder note as one
// short line, and the question that waits for the owner. Kept apart from the
// components so it is checked on its own.

import type { TFunction } from "i18next";

import type { CardPanel } from "../../api/schemas/factory.ts";
import { ENGLISH } from "../../i18n/messages.ts";
import { pauseLine } from "./sign-look.ts";

export type Said = CardPanel["said"][number];

// The board's columns, which the page already knows a card by.
export type Place = "todo" | "building" | "review" | "done";

// The builder works a card in up to three sessions in a row.
export const SESSIONS = 3;

// Where a card is, for the icon beside the status line.
export type Where = "building" | "asking" | "review" | "done" | "other";

// The notes that wait for an answer or a decision from the owner.
const ASKS: readonly string[] = ["question", "blocked"];
const RETRY_NOTES: readonly string[] = [
  "failed",
  "setup-failed",
  "checks-failed",
  "out-of-sessions",
];

const isAsk = (one: Said) =>
  one.by === "factory" && one.note !== null && ASKS.includes(one.note);

// The question the owner has not answered: the factory's last word asks, and
// nobody has written since.
export function openAsk(said: Said[]): Said | null {
  const at = said.findLastIndex((one) => one.by === "factory");
  const one = said[at];
  if (!one || !isAsk(one)) return null;
  return said.slice(at + 1).some((later) => later.by === "person") ? null : one;
}

// Which session of the builder's a note closes, or the next one: the
// "progress" notes since the last start, counted.
function sessionAt(said: Said[], before: number): number {
  const earlier = said.slice(0, before);
  const started = earlier.findLastIndex((one) => one.note === "started");
  const done = earlier
    .slice(started + 1)
    .filter((one) => one.note === "progress").length;
  return done + 1;
}

// One short line for a builder note, in words that never repeat the note's
// own text: which session of three it finished, what kind of word it was.
export function noteLine(
  said: Said[],
  at: number,
  m: TFunction = ENGLISH,
): string {
  const one = said[at];
  if (!one?.note) return "";
  if (one.note === "progress")
    return m("factory.note.progress", {
      n: Math.min(sessionAt(said, at), SESSIONS),
      of: SESSIONS,
    });
  return m(`factory.note.${NOTE_WORDS[one.note] ?? "other"}`);
}

// The note kinds the factory writes (server: builder/protocol.ts) and the
// key of the line each gets; the others read as "Update".
type NoteKey =
  | "question"
  | "planAgreed"
  | "blocked"
  | "failed"
  | "notStarted"
  | "started"
  | "movedBack"
  | "reviewReady"
  | "merged"
  | "fixed"
  | "checksFailed"
  | "outOfSessions"
  | "paused"
  | "replied"
  | "didItWork"
  | "byHand"
  | "nothingToChange"
  | "tried"
  | "waitingRoom"
  | "held"
  | "other";
const NOTE_WORDS: Record<string, NoteKey | undefined> = {
  question: "question",
  "plan-agreed": "planAgreed",
  blocked: "blocked",
  failed: "failed",
  "setup-failed": "failed",
  "not-started": "notStarted",
  started: "started",
  "moved-back": "movedBack",
  "review-ready": "reviewReady",
  merged: "merged",
  fixed: "fixed",
  "checks-failed": "checksFailed",
  "out-of-sessions": "outOfSessions",
  paused: "paused",
  replied: "replied",
  "did-it-work": "didItWork",
  "by-hand": "byHand",
  "nothing-to-change": "nothingToChange",
  tried: "tried",
  "waiting-room": "waitingRoom",
  held: "held",
};

type StatusKey =
  | "building"
  | "backInTodo"
  | "asking"
  | "blocked"
  | "failed"
  | "outOfSessions"
  | "checksFailed"
  | "reviewReady"
  | "fixed"
  | "planAgreed"
  | "movedBack"
  | "paused"
  | "held"
  | "byHand"
  | "done"
  | "todo"
  | "planned"
  | "notPlanned";

// What the factory's last note says about where the card is.
const BY_NOTE: Record<string, [StatusKey, Where] | undefined> = {
  question: ["asking", "asking"],
  blocked: ["blocked", "asking"],
  failed: ["failed", "other"],
  "setup-failed": ["failed", "other"],
  "out-of-sessions": ["outOfSessions", "asking"],
  "checks-failed": ["checksFailed", "other"],
  "review-ready": ["reviewReady", "review"],
  fixed: ["fixed", "review"],
  "moved-back": ["movedBack", "other"],
  paused: ["paused", "other"],
  "by-hand": ["byHand", "other"],
};

// Where the card is on the board, when no note says more.
const BY_PLACE: Partial<Record<Place, [StatusKey, Where]>> = {
  review: ["reviewReady", "review"],
  todo: ["todo", "other"],
};

type Card = {
  place: Place | null;
  building: boolean;
  // Whether the card carries an agreed plan.
  planned: boolean;
  said: Said[];
  // Waiting for a pause to end, from the server's reading of the thread.
  pause?: CardPanel["pause"];
};

// The factory's last note on a card, and whether the owner wrote after it.
function lastNoteOf(said: Said[]): { note: string | null; answered: boolean } {
  const at = said.findLastIndex((one) => one.note !== null);
  return {
    note: said[at]?.note ?? null,
    answered: said.slice(at + 1).some((one) => one.by === "person"),
  };
}

// Paused by the owner: the factory's last note is "held" and the owner
// said nothing since (Resume is the owner's word).
export function isHeld(said: Said[]): boolean {
  const { note, answered } = lastNoteOf(said);
  return note === "held" && !answered;
}

// Which control a building card has: Resume and Back to To do when the
// owner paused it, Carry on now while it waits for a pause to end, else
// Pause.
export function controlsOf(
  panel: Pick<CardPanel, "building" | "pause" | "said">,
): "none" | "held" | "paused" | "running" {
  if (!panel.building) return "none";
  if (isHeld(panel.said)) return "held";
  return panel.pause ? "paused" : "running";
}

// Build here, beside those: on a card in In progress another computer's
// factory holds (the board's builtBy), to take it over.
export function canBuildHere(
  panel: Pick<CardPanel, "building">,
  builtBy: { here: boolean } | null,
): boolean {
  return panel.building && builtBy?.here === false;
}

// Building: which session of the builder's it is in, or paused by the
// owner while in In progress.
function buildingOf(
  said: Said[],
  doing: boolean,
): [StatusKey, Where, { n: number; of: number }?] {
  if (doing && isHeld(said)) return ["held", "other"];
  const n = Math.min(sessionAt(said, said.length), SESSIONS);
  return ["building", "building", { n, of: SESSIONS }];
}

function returnedToTodo(note: string | null, answered: boolean): boolean {
  return (
    answered &&
    note !== null &&
    (ASKS.includes(note) || RETRY_NOTES.includes(note))
  );
}

function choose(card: Card): [StatusKey, Where, { n: number; of: number }?] {
  const { place, said } = card;
  if (place === "done") return ["done", "done"];
  const { note, answered } = lastNoteOf(said);
  const asks = note !== null && ASKS.includes(note);
  // A question nobody answered yet comes first, in whichever column.
  if (asks && !answered) return BY_NOTE[note] ?? ["asking", "asking"];
  if (card.building || place === "building")
    return buildingOf(said, card.building);
  // The owner answered the builder's last word: the card is back in To do.
  if (returnedToTodo(note, answered)) return ["backInTodo", "other"];
  return (
    told(note, place) ?? [card.planned ? "planned" : "notPlanned", "other"]
  );
}

// What the last note says, else the column the card is in, else that the
// plan is agreed.
function told(
  note: string | null,
  place: Place | null,
): [StatusKey, Where] | undefined {
  if (note && BY_NOTE[note]) return BY_NOTE[note];
  if (place && BY_PLACE[place]) return BY_PLACE[place];
  return note === "plan-agreed" ? ["planAgreed", "other"] : undefined;
}

// The one plain line at the top of a card: where it is.
export function statusOf(
  card: Card,
  m: TFunction = ENGLISH,
): { words: string; where: Where } {
  if (card.pause && card.building)
    return {
      words: pauseLine(card.pause, m),
      where: "other",
    };
  const [key, where, params] = choose(card);
  return { words: m(`factory.status.${key}`, params), where };
}
