// One question, shown in up to two places: the ask under Doodle's message is
// the record, and the board's things it names (a comparison table, the ways
// side by side, a sketch) are its other face. Here is what the two have to do
// with each other: the answers the board gives a question, the board after a
// tap, and after the team's own words.

import type { Board, Said, Thing } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { applyAct } from "./board-acts.ts";

export type Ask = NonNullable<Said["ask"]>;
export type Question = Extract<Ask, { kind: "answers" | "sketch" }>;

type Chip = Extract<Ask, { kind: "answers" }>["chips"][number];
type Choice = Extract<Thing, { kind: "choice" }>;
type Drawing = Extract<Thing, { kind: "drawing" }>;

export const isQuestion = (ask: Ask): ask is Question =>
  ask.kind === "answers" || ask.kind === "sketch";

// The words a tap sends to the chat: "about: answer", or the answers alone.
export function pickedWords(ask: Ask, picked: string[]): string {
  const words = picked.join(", ");
  return ask.kind === "answers" && ask.about ? `${ask.about}: ${words}` : words;
}

function named(board: Board, id: string): Thing {
  const thing = board.things.find((one) => one.id === id);
  if (!thing) throw new Refused(`There is no thing “${id}” on the board.`);
  return thing;
}

// The answers a tap question has because the board shows it: a table's ways,
// or the titles of the ways side by side.
export function boardAnswers(
  board: Board,
  shows: string[],
): { chips: Chip[]; recommended?: string } {
  const things = shows.map((id) => named(board, id));
  const [first] = things;
  if (things.length === 1 && first?.kind === "choice") return tableOf(first);
  const ways = things.filter(
    (one): one is Drawing => one.kind === "drawing" && Boolean(one.way),
  );
  if (ways.length < 2 || ways.length < things.length)
    throw new Refused(
      "A tap question is shown by one table, or by the ways side by side (all of them). For a sketch with its own control, ask with kind sketch.",
    );
  return { chips: ways.map((one) => ({ label: one.title })) };
}

function tableOf(choice: Choice) {
  const recommended = choice.options.find(
    (one) => one.key === choice.recommended,
  )?.name;
  return {
    chips: choice.options.map((one) => ({
      label: one.name,
      ...(one.difference ? { line: one.difference } : {}),
    })),
    ...(recommended ? { recommended } : {}),
  };
}

// The one sketch a sketch question is answered in.
export function sketchShown(board: Board, shows: string[]): void {
  const [first, ...more] = shows.map((id) => named(board, id));
  if (
    more.length > 0 ||
    first?.kind !== "drawing" ||
    first.drawing.form !== "html" ||
    !first.drawing.interactive
  )
    throw new Refused(
      "A sketch question names one drawing: your interactive sketch (draw, interactive true).",
    );
}

// The board after a tap on a question it shows: the table's way chosen, or
// the way picked. Refused when what was picked is not there any more.
export function tapped(board: Board, ask: Ask, label: string): Board {
  if (ask.kind !== "answers" || !ask.shows) return board;
  for (const id of ask.shows) {
    const thing = board.things.find((one) => one.id === id);
    if (thing?.kind === "choice") {
      const option = thing.options.find((one) => one.name === label);
      if (!option) continue;
      const act = { act: "choose", id, option: option.key } as const;
      return applyAct(board, act, "person").board;
    }
    if (thing?.kind === "drawing" && thing.title === label)
      return applyAct(board, { act: "pick-way", id }, "person").board;
  }
  throw new Refused("That answer is not on the board any more.");
}

// The board after the team answered in their own words: what showed the
// question waits for nothing more.
export function settledInWords(board: Board, ask: Ask): Board {
  if (!isQuestion(ask) || !ask.shows) return board;
  const shown = new Set(ask.shows);
  return {
    ...board,
    things: board.things.map((one) =>
      shown.has(one.id) && (one.kind === "choice" || one.kind === "drawing")
        ? { ...one, ownWords: true }
        : one,
    ),
  };
}
