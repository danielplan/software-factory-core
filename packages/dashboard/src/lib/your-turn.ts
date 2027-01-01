// The cards on which nothing happens until the owner acts, for the one bar
// above the board: a question, a stop, a merge that did not get through, or a
// card Mimic wants them to look at. Kept apart from the page so it is checked
// on its own.

import type { TFunction } from "i18next";

import type { FactoryCard, FactoryView } from "../api/schemas/factory.ts";
import { type Halt, haltTitle } from "./halt-words.ts";
import { type Proven, type Result, SHOWN_ORDER } from "./result-look.ts";
import { QUESTION, reasonOf, type Stuck } from "./stuck-view.ts";

type Known = {
  number: number;
  title: string;
  url: string;
  since: string;
  // How it stands, or what is asked, in a line.
  headline: string;
};
// A question or a stop to answer (stuck-popup.tsx), or a finished card with
// what went through and what did not (turn-report.tsx).
export type Turn = Known &
  (
    | { kind: "answer"; stuck: Stuck }
    | { kind: "report"; card: FactoryCard | null; halt: Halt | null }
  );

// A word from before it was kept short is a whole paragraph: no headline.
const LONGEST = 90;
export const shortSay = (card: FactoryCard | null): string | null => {
  const say = card?.verdict?.say ?? "";
  return say && say.length <= LONGEST ? say : null;
};

function headlineOf(card: FactoryCard, t: TFunction): string {
  if (card.verdict?.word === "broken") return t("factory.turn.broken");
  return shortSay(card) ?? t("factory.turn.look");
}

const waitsToMerge = (card: FactoryCard) =>
  card.verdict !== null &&
  card.verdict.word !== "works" &&
  !card.merging &&
  !card.openRun;

export function turnsOf(view: FactoryView, t: TFunction): Turn[] {
  const cards = view.columns.flatMap((column) => column.cards);
  const answers = [
    ...view.stuck,
    ...view.waiting.map((one) => ({
      ...one,
      note: QUESTION,
      since: one.since ?? "",
    })),
  ].map((stuck): Turn => ({
    kind: "answer",
    number: stuck.number,
    title: stuck.title,
    url: stuck.url,
    since: stuck.since,
    headline: stuck.ask?.overtaken
      ? t("factory.turn.overtaken")
      : (stuck.ask?.question ?? reasonOf(stuck, t)),
    stuck,
  }));
  const halted = view.halted.map((one): Turn => ({
    kind: "report",
    number: one.number,
    title: one.title,
    url: one.url,
    since: one.since ?? "",
    headline: one.halt.told?.headline ?? haltTitle(one.halt, t),
    card: cards.find((card) => card.number === one.number) ?? null,
    halt: one.halt,
  }));
  const review = view.columns.find((column) => column.id === "review");
  const looks = (review?.cards ?? [])
    .filter(waitsToMerge)
    .map((card): Turn => ({
      kind: "report",
      number: card.number,
      title: card.title,
      url: card.url,
      since: card.verdict?.since ?? "",
      headline: headlineOf(card, t),
      card,
      halt: null,
    }));
  // A card is said once: a question comes before a stop, a stop before a look.
  const seen = new Set<number>();
  return [...answers, ...halted, ...looks]
    .filter((one) => {
      if (seen.has(one.number)) return false;
      seen.add(one.number);
      return true;
    })
    .sort((a, b) => a.since.localeCompare(b.since));
}

export type Line = { text: string; means: string };

// What stands under a line, as one short sentence or two: its first
// paragraph, without pictures. Steps and code are for Details.
const MEANS = 170;
export function meansOf(body: string): string {
  const first =
    body
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .find((part) => part && !part.startsWith("![")) ?? "";
  if (/^([-*>#|]|\d+[.)]|```|~~~)/.test(first)) return "";
  const line = first.replace(/\s+/g, " ");
  if (line.length <= MEANS) return line;
  // Whole sentences only, as many as fit; none that fits: nothing.
  const end = line.slice(0, MEANS).search(/[.!?](?=[^.!?]*$)/);
  return end > 0 ? line.slice(0, end + 1) : "";
}

// The card's lines by their result, those that did not work first. The board
// knows only the words of the open ones, until the card's page is read.
export function linesOf(
  page: { lines: { result: Result; text: string; body: string }[] } | null,
  proven: Proven | null,
): { result: Result; lines: Line[] }[] {
  const known = (result: Result): Line[] => {
    if (page)
      return page.lines
        .filter((one) => one.result === result)
        .map((one) => ({
          text: one.text,
          means: result === "works" ? "" : meansOf(one.body),
        }));
    if (result === "works") return [];
    return (proven?.[result] ?? []).map((text) => ({ text, means: "" }));
  };
  return SHOWN_ORDER.map((result) => ({
    result,
    lines: known(result),
  })).filter((one) => one.lines.length > 0);
}
