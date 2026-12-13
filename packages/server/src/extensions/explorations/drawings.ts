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
  | { act: "drawing"; title: string; drawing: Drawing }
  | {
      act: "redraw";
      id: string;
      title?: string;
      drawing?: Drawing;
    }
  | { act: "react"; id: string; reaction: DrawingReaction; words?: string };

type DrawingThing = Extract<Thing, { kind: "drawing" }>;

const FORMS_SAID =
  'storyboard (how it fits into someone\'s day: panels of when and what happens, each with a scene of 2 or 3 pictograms), timeline (when, how often, when it stops: points with an icon, the important ones stressed), rules (what happens in which case: rows of when and then; an open on a row nobody decided yet), message (the words someone else reads: an email, a text, a notice), screen (a UI sketch of one screen, on a phone or a computer, top to bottom: header, tabs, search, heading, text, card, item, list, row, stat, banner, image, input, checkbox, toggle, button, badge, divider, nav, and open: a spot still to decide), screens (two to four screens in a row, each with what takes you to the next: a flow), before-after (what changes for the person), data (what the app has to keep, the new fields marked new) play (you act as the app in a few steps, the team clicks through the choices) or html (drawn openly: free HTML with Tailwind classes, plain lines and few colours, simple short text; mark an open spot with data-open="what is open" and each of its choices, inside it, with data-choice="choice"; the board draws a dashed box around the spot and a tap on a choice goes to the chat)';

export const DRAW_TOOLS: BoardTool[] = [
  {
    name: "draw",
    description: `A drawing of the open question on the board, in the form that settles it, drawn in seconds: ${FORMS_SAID}. Draw the question, not the whole idea: one drawing, a few short words in the team's own terms. Draw it with pictures: give each storyboard panel a scene (2 or 3 pictograms: who, where or with what, what happens) and timeline points an icon. Fill in your best guess; where something is really still the team's to decide, give that panel, point, rules row or screen part (type open) an open: what is still open, named in two to four words ("Delivery time", "Who gets the text"), never the question itself. The board only marks the spot; the question is asked once, in the chat with the ask tool (one at a time), and you redraw with their answer. The team can also press Looks right on the drawing.`,
    input: {
      title: z.string().min(1).max(80).describe("What it shows, a few words."),
      drawing: drawingSchema,
      ...FROM,
    },
    act: (a) => ({
      act: "drawing",
      title: String(a.title),
      drawing: drawingSchema.parse(a.drawing),
      ...fromOf(a),
    }),
  },
  {
    name: "redraw",
    description:
      "Change a drawing by its id: its title or the whole drawing again (same or another form). Its looks-right is cleared, so the team answers the new one.",
    input: {
      id: z.string(),
      title: z.string().min(1).max(80).optional(),
      drawing: drawingSchema.optional(),
    },
    act: (a) => ({
      act: "redraw",
      id: String(a.id),
      ...(typeof a.title === "string" ? { title: a.title } : {}),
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
  // Words that start with a comma or a colon follow the title as they are
  // (a choice picked in an open sketch: ", When it goes: Right away").
  const after = words ? (/^[,:]/.test(words) ? words : ": " + words) : "";
  if (act.reaction === "no")
    return `No to “${title}”${after || ", not like this"}.`;
  return `On “${title}”${after || "."}`;
}
