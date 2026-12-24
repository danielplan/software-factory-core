// Drawings on an exploration's board: the kobold draws freely in HTML or SVG
// (draw-tool.ts), in seconds, instead of making a prototype. The team
// answers each with Looks right or a comment, said in the conversation at
// once. Its acts, and what the team said, in words.

import {
  type Board,
  type Drawing,
  DRAWING_REACTIONS,
  type DrawingReaction,
  type Thing,
} from "@software-factory/core";
import { Refused } from "../../refused.ts";
import { saysOf, spotAnswers } from "./drawing-html.ts";
import { newId, thingOf, withThing } from "./board-things.ts";

export type DrawingAct =
  | {
      act: "drawing";
      title: string;
      drawing: Drawing;
      way?: Way;
      technical?: boolean;
    }
  | {
      act: "redraw";
      id: string;
      title?: string;
      drawing?: Drawing;
    }
  | { act: "react"; id: string; reaction: DrawingReaction; words?: string }
  // The team picks one of the ways: the others are removed.
  | { act: "pick-way"; id: string };

// A drawing changed, answered, or picked as the way (drawingActed).
export type DrawingActed = Exclude<DrawingAct, { act: "drawing" }>;

export function isDrawingAct(act: { act: string }): act is DrawingActed {
  return ["redraw", "react", "pick-way"].includes(act.act);
}

export type Way = "A" | "B" | "C" | "D";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;

// A new drawing (who put it there and its place are the caller's).
export function newDrawing(
  board: Board,
  act: Extract<DrawingAct, { act: "drawing" }>,
): Omit<DrawingThing, "agreed" | "place" | "by"> {
  return {
    id: newId(board, "drawing"),
    kind: "drawing",
    title: act.title.trim(),
    drawing: act.drawing,
    ...(act.way ? { way: act.way } : {}),
    ...(act.way && act.technical ? { technical: true } : {}),
  };
}

function drawingOf(board: Board, id: string): DrawingThing {
  const thing = thingOf(board, id);
  if (thing.kind !== "drawing") throw new Refused(`${id} is not a drawing.`);
  return thing;
}

// A drawing changed, or answered.
export function drawingActed(
  board: Board,
  act: Exclude<DrawingAct, { act: "drawing" }>,
): { board: Board; said: string } {
  const thing = drawingOf(board, act.id);
  if (act.act === "pick-way") return wayPicked(board, thing);
  if (act.act === "react") {
    if (!DRAWING_REACTIONS.includes(act.reaction))
      throw new Refused("Yes, change or no.");
    return {
      board: withThing(board, { ...thing, reaction: act.reaction }),
      said: `${act.id}: ${act.reaction}.`,
    };
  }
  const next: DrawingThing = {
    ...thing,
    ...(act.title ? { title: act.title.trim() } : {}),
    ...(act.drawing ? { drawing: act.drawing } : {}),
  };
  // A new drawing is answered again.
  delete next.reaction;
  if (act.drawing) redrawnAnswer(thing, next);
  return { board: withThing(board, next), said: `Redrew ${act.id}.` };
}

const interactive = (thing: DrawingThing) =>
  thing.drawing.form === "html" && thing.drawing.interactive === true;

// What the team answered, after the drawing was drawn again. A sketch with a
// control keeps the answer sent (the picture of the drawing before goes), and
// stays one, so it can be changed and sent again.
function redrawnAnswer(before: DrawingThing, next: DrawingThing): void {
  if (interactive(before) && interactive(next)) {
    if (before.sent)
      next.sent = { words: before.sent.words, state: before.sent.state };
    return;
  }
  if (before.sent)
    throw new Refused(
      `The team answered in ${before.id}: draw it again with interactive true, so their answer stays and can be sent again, or draw something new.`,
    );
  delete next.ownWords;
}

// A sketch with a control that nothing was sent from and no words settled:
// it waits for the team, as an asked question does. Ways are picked instead.
export function waitingSketches(board: Board): DrawingThing[] {
  return board.things.filter(
    (one): one is DrawingThing =>
      one.kind === "drawing" &&
      interactive(one) &&
      !one.way &&
      !one.aside &&
      !one.sent &&
      !one.ownWords,
  );
}

// A way of the set of technical ways, or of the set of product ways.
const inSet = (one: DrawingThing, technical: boolean) =>
  Boolean(one.way) && Boolean(one.technical) === technical;

// One way picked: it is agreed and stays where it is; the other ways of its
// set (the technical ways are a set apart) are taken off the board with
// their arrows.
function wayPicked(
  board: Board,
  thing: DrawingThing,
): { board: Board; said: string } {
  if (!thing.way) throw new Refused(`${thing.id} is not one of the ways.`);
  const others = board.things.filter(
    (one) =>
      one.kind === "drawing" &&
      one.id !== thing.id &&
      inSet(one, Boolean(thing.technical)),
  );
  const gone = new Set(others.map((one) => one.id));
  const things = board.things
    .filter(
      (one) => !gone.has(one.id) && !(one.kind === "mark" && gone.has(one.on)),
    )
    .map((one) =>
      one.id === thing.id ? { ...thing, reaction: "yes" as const } : one,
    );
  const links = board.links.filter(
    (one) => !gone.has(one.from) && !gone.has(one.to),
  );
  return {
    board: { things, links },
    said: `Picked way ${thing.way}.`,
  };
}

// Ways side by side that wait for the team to pick one. A way picked earlier
// is the baseline now, not one of them.
export function waysWaiting(board: Board): string | null {
  const waiting = (technical: boolean) =>
    board.things.filter(
      (one) =>
        one.kind === "drawing" &&
        one.reaction !== "yes" &&
        !one.ownWords &&
        inSet(one, technical),
    ).length >= 2;
  if (waiting(false)) return "the ways side by side";
  return waiting(true) ? "the technical ways side by side" : null;
}

// What the team said to a drawing, said in the conversation:
// "Yes to “When reminders go out”." / "Change “…”: only after 14 days."
export function reactionWords(
  board: Board,
  act: Extract<DrawingAct, { act: "react" }>,
): string {
  const { title } = drawingOf(board, act.id);
  const words = act.words?.trim();
  if (act.reaction === "yes") return `“${title}” looks right.`;
  const after = words ? ": " + words : "";
  if (act.reaction === "no")
    return `No to “${title}”${after || ", not like this"}.`;
  return `On “${title}”${after || "."}`;
}

export type PartPick = {
  id: string;
  screen?: number;
  part: number;
  picked: string;
};

// One of an open part's answers, tapped in the sketch, said in the
// conversation: "On “B · Overview” (All projects), “What each card shows”:
// Builder state."
export function pickedPartWords(board: Board, act: PartPick): string {
  const { title, drawing } = drawingOf(board, act.id);
  if (drawing.form === "html") return pickedSpotWords(title, drawing.html, act);
  const screen = screenOf(drawing, act.screen ?? 0);
  const part = screen?.parts[act.part];
  if (!screen || !part) throw new Refused(`${act.id} has no such part.`);
  if (!part.choices?.includes(act.picked))
    throw new Refused("Pick one of the part's answers.");
  const which = drawing.form === "screens" ? " (" + screen.screen + ")" : "";
  return `On “${title}”${which}, “${partName(part)}”: ${act.picked}.`;
}

// A click on a spot of a drawing in HTML that says something (data-say): its
// words, as they are, said in the conversation as the team's own. Only words
// the drawing carries count.
export function saidWords(
  board: Board,
  act: { id: string; words: string },
): string {
  const { drawing } = drawingOf(board, act.id);
  if (drawing.form !== "html" || !saysOf(drawing.html).includes(act.words))
    throw new Refused("That is not something this drawing says.");
  return act.words;
}

// An open spot's answer in a drawing in HTML (data-choices), by its place
// among the spots that carry answers.
function pickedSpotWords(title: string, html: string, act: PartPick): string {
  const spot = spotAnswers(html)[act.part];
  if (!spot) throw new Refused(`${act.id} has no such spot.`);
  if (!spot.choices.includes(act.picked))
    throw new Refused("Pick one of the spot's answers.");
  return `On “${title}”, “${spot.open}”: ${act.picked}.`;
}

type Screen = Pick<Extract<Drawing, { form: "screen" }>, "screen" | "parts">;
type Part = Screen["parts"][number];

function screenOf(drawing: Drawing, at: number): Screen | undefined {
  if (drawing.form === "screen") return drawing;
  if (drawing.form === "screens") return drawing.screens[at];
  return undefined;
}

function partName(part: Part): string {
  return (
    part.open ??
    (part.text || part.label || part.items?.slice(0, 3).join(", ") || part.type)
  );
}
