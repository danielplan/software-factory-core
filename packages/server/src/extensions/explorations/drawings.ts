// Drawings on an exploration's board: the kobold draws the open question in
// the form that settles it (a storyboard, a timeline, rules, a message, a
// screen, before and after, the data kept, a play-through), in seconds,
// instead of making a prototype. The team answers each with Looks right or
// a comment, said in the conversation at once. Its tools, its acts and its line on
// the board the kobold reads.

import {
  type Board,
  type Drawing,
  DRAWING_REACTIONS,
  type DrawingReaction,
  drawingSchema,
  type Thing,
} from "@software-factory/core";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import type { BoardTool } from "./arrange-tools.ts";
import { newId, thingOf, withThing } from "./board-things.ts";
import { FROM, fromOf } from "./from-input.ts";

export type DrawingAct =
  | { act: "drawing"; title: string; madeUp: boolean; drawing: Drawing }
  | {
      act: "redraw";
      id: string;
      title?: string;
      madeUp?: boolean;
      drawing?: Drawing;
    }
  | { act: "react"; id: string; reaction: DrawingReaction; words?: string };

type DrawingThing = Extract<Thing, { kind: "drawing" }>;

const FORMS_SAID =
  "storyboard (how it fits into someone's day: panels of when and what happens), timeline (when, how often, when it stops: points, the important ones stressed), rules (what happens in which case: rows of when and then; an open on a row nobody decided yet), message (the words someone else reads: an email, a text, a notice), screen (a UI sketch of one screen, on a phone or a computer, top to bottom: header, tabs, search, heading, text, card, item, list, row, stat, banner, image, input, checkbox, toggle, button, badge, divider, nav, and open: a spot still to decide), screens (two to four screens in a row, each with what takes you to the next: a flow), before-after (what changes for the person), data (what the app has to keep, the new fields marked new) or play (you act as the app in a few steps, the team clicks through the choices)";

export const DRAW_TOOLS: BoardTool[] = [
  {
    name: "draw",
    description: `A drawing of the open question on the board, in the form that settles it, drawn in seconds: ${FORMS_SAID}. Draw the question, not the whole idea: one drawing, a few short words in the team's own terms. Mark madeUp when names, amounts or figures in it are invented. Fill in your best guess; where something is really still the team's to decide, give that panel, point, rules row or screen part (type open) an open: the question and 2 or 3 short answers, shown in the drawing as a small question card they answer with a click. Never mark open spots with a question mark in the words. The team answers on the drawing (Looks right, or a click on an open answer); words come in the chat.`,
    input: {
      title: z.string().min(1).max(80).describe("What it shows, a few words."),
      madeUp: z
        .boolean()
        .describe("Names, amounts or figures in it are invented."),
      drawing: drawingSchema,
      ...FROM,
    },
    act: (a) => ({
      act: "drawing",
      title: String(a.title),
      madeUp: a.madeUp === true,
      drawing: drawingSchema.parse(a.drawing),
      ...fromOf(a),
    }),
  },
  {
    name: "redraw",
    description:
      "Change a drawing by its id: its title, whether it is made up, or the whole drawing again (same or another form). Its looks-right is cleared, so the team answers the new one.",
    input: {
      id: z.string(),
      title: z.string().min(1).max(80).optional(),
      madeUp: z.boolean().optional(),
      drawing: drawingSchema.optional(),
    },
    act: (a) => ({
      act: "redraw",
      id: String(a.id),
      ...(typeof a.title === "string" ? { title: a.title } : {}),
      ...(typeof a.madeUp === "boolean" ? { madeUp: a.madeUp } : {}),
      ...(a.drawing ? { drawing: drawingSchema.parse(a.drawing) } : {}),
    }),
  },
];

// A new drawing (who put it there and its place are the caller's).
export function newDrawing(
  board: Board,
  act: Extract<DrawingAct, { act: "drawing" }>,
): Omit<DrawingThing, "agreed" | "place" | "by"> {
  return {
    id: newId(board, "drawing"),
    kind: "drawing",
    title: act.title.trim(),
    madeUp: act.madeUp,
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
    ...(act.madeUp === undefined ? {} : { madeUp: act.madeUp }),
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
