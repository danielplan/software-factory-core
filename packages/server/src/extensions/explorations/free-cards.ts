// What is done with cards with no type: made or changed (a new version),
// another version shown, put away and brought back. Nothing here removes a
// card or a version.

import {
  type Board,
  CARD_FORMATS,
  type CardVersion,
  newVersion,
  shownVersion,
  type Thing,
  versionShown,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { newId, thingOf, withThing } from "./board-things.ts";
import { checkCardHtml } from "./drawing-html.ts";

export type CardFormat = (typeof CARD_FORMATS)[number];

export type CardAct =
  | {
      act: "card";
      id?: string;
      title?: string;
      content?: string;
      format?: CardFormat;
    }
  | { act: "away"; ids: string[]; instead?: string }
  | { act: "back"; ids: string[] }
  | { act: "version"; id: string; shown: number };

type By = Thing["by"];
type Card = Extract<Thing, { kind: "card" }>;

export function cardOf(board: Board, id: string): Card {
  const thing = thingOf(board, id);
  if (thing.kind !== "card")
    throw new Refused(`${id} is not a card: it can only be read.`);
  return thing;
}

function checked(content: string, format: CardFormat): string {
  if (format === "html") return checkCardHtml(content);
  const text = content.trim();
  if (!text) throw new Refused("A card holds something: content is empty.");
  return text;
}

type Write = Extract<CardAct, { act: "card" }>;

// The version a write makes: what is not given stays as the version shown.
function versionOf(act: Write, by: By, was?: CardVersion): CardVersion {
  const title = act.title?.trim() || was?.title;
  if (!title) throw new Refused("A new card needs a title.");
  const format = act.format ?? was?.format ?? "html";
  const content =
    act.content === undefined ? was?.content : checked(act.content, format);
  if (content === undefined) throw new Refused("A new card needs content.");
  return { title, content, format, at: new Date().toISOString(), by };
}

export function newCard(
  board: Board,
  act: Write,
  by: By,
): Omit<Card, "agreed" | "place" | "by"> {
  const version = versionOf(act, by);
  return {
    id: newId(board, "card"),
    kind: "card",
    title: version.title,
    versions: [version],
    shown: 0,
  };
}

function cardChanged(board: Board, act: Write, by: By): Board {
  const card = cardOf(board, act.id ?? "");
  if (by !== "person" && card.by === "person")
    throw new Refused(
      `${card.id} is the team's own: you may move it, never change it.`,
    );
  const version = versionOf(act, by, shownVersion(card));
  // What was tapped belonged to the version before.
  const next = newVersion(card, version);
  delete next.sent;
  return withThing(board, next);
}

function putAway(board: Board, ids: string[], instead?: string): Board {
  if (instead) cardOf(board, instead);
  return ids.reduce((now, id) => {
    const card = cardOf(now, id);
    if (id === instead) throw new Refused(`${id} is the one taken.`);
    return withThing(now, {
      ...card,
      away: true,
      ...(instead ? { awayFor: instead } : {}),
    });
  }, board);
}

function broughtBack(board: Board, ids: string[]): Board {
  return ids.reduce((now, id) => {
    const card = { ...cardOf(now, id) };
    delete card.away;
    delete card.awayFor;
    return withThing(now, card);
  }, board);
}

function otherVersion(board: Board, id: string, shown: number): Board {
  const card = cardOf(board, id);
  if (!card.versions[shown])
    throw new Refused(`${id} has no version ${String(shown + 1)}.`);
  const next = versionShown(card, shown);
  if (shown !== card.shown) delete next.sent;
  return withThing(board, next);
}

const CARD_ACTS = new Set(["card", "away", "back", "version"]);

export const isCardAct = <A extends { act: string }>(
  act: A,
): act is A & CardAct => CARD_ACTS.has(act.act);

// Every card act but making a new one, and what it did.
export function cardDone(
  board: Board,
  act: CardAct,
  by: By,
): { board: Board; said: string } {
  switch (act.act) {
    case "card": {
      return {
        board: cardChanged(board, act, by),
        said: `Changed ${act.id ?? ""}: a new version, the one before is kept.`,
      };
    }
    case "away": {
      return {
        board: putAway(board, act.ids, act.instead),
        said: `Put away ${act.ids.join(", ")}: one tap away.`,
      };
    }
    case "back": {
      return {
        board: broughtBack(board, act.ids),
        said: `Brought back ${act.ids.join(", ")}.`,
      };
    }
    case "version": {
      return {
        board: otherVersion(board, act.id, act.shown),
        said: `Showing version ${String(act.shown + 1)} of ${act.id}.`,
      };
    }
  }
}

// The words on a card, without its tags and what styles and scripts hold.
export const wordsOn = (content: string): string =>
  content
    .split(/<\/(?:style|script)>/i)
    .map((part) => part.split(/<(?:style|script)\b/i)[0])
    .join(" ")
    // Each tag, from its "<" to its ">".
    .split("<")
    .map((part, at) => (at === 0 ? part : part.slice(part.indexOf(">") + 1)))
    .join(" ")
    .replaceAll(/\s+/g, " ")
    .trim();
