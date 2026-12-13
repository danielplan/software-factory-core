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
import { newId, thingOf, withThing } from "./board-things.ts";

export type DrawingAct =
  | { act: "drawing"; title: string; drawing: Drawing }
  | {
      act: "redraw";
      id: string;
      title?: string;
      drawing?: Drawing;
    }
  | { act: "react"; id: string; reaction: DrawingReaction; words?: string };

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
  return { board: withThing(board, next), said: `Redrew ${act.id}.` };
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
