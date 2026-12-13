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
  | { act: "drawing"; title: string; drawing: Drawing; way?: Way }
  | {
      act: "redraw";
      id: string;
      title?: string;
      drawing?: Drawing;
    }
  | { act: "react"; id: string; reaction: DrawingReaction; words?: string }
  // The team picks one of the ways: the others are set aside.
  | { act: "pick-way"; id: string };

// A drawing changed, answered, or picked as the way (drawingActed).
export type DrawingActed = Exclude<DrawingAct, { act: "drawing" }>;

export function isDrawingAct(act: { act: string }): act is DrawingActed {
  return ["redraw", "react", "pick-way"].includes(act.act);
}

const WAYS = ["A", "B", "C"] as const;
type Way = (typeof WAYS)[number];

type DrawingThing = Extract<Thing, { kind: "drawing" }>;

const FORMS_SAID =
  "screen (a sketch of one screen, on a phone or a computer, top to bottom: header, tabs, search, heading, text, card, item, list, row, stat, banner, image, input, checkbox, toggle, button, badge, divider, nav, and open: a spot still to decide), screens (two to four screens in a row, each with what takes you to the next: a flow), message (the words someone else reads: an email, a text, a notice), rules (what happens in which case: rows of when and then; an open on a row nobody decided yet), timeline (when, how often, when it stops: points with an icon, the important ones stressed), before-after (what changes for the person), data (what the app has to keep, the new fields marked new) play (you act as the app in a few steps, the team clicks through the choices) or storyboard (a line of thinking or how it goes over a day: panels of when and what happens, each with a scene of 2 or 3 pictograms)";

export const DRAW_TOOLS: BoardTool[] = [
  {
    name: "draw",
    description: `A drawing of the open question on the board, in the form that settles it, drawn in seconds: ${FORMS_SAID}. A sketch shows a way in whatever form makes it clearest: how it looks (screen, screens), how it behaves (rules, timeline), or the line of thinking and logic behind it (storyboard, before-after, play). When there are several really different ways, draw two or three side by side, each its own drawing with its way (A, B, C). A few short words in the team's own terms; give storyboard panels a scene and timeline points an icon. The team can use a screen sketch to see how it works: tabs switch, switches and checkboxes flip, and in screens a part with goes (the screen it takes you to, from 0) moves them there when they try the flow, so give the parts that move someone on a goes. On an open screen part, give two to four choices (a few words each) when the ways are clear: the team picks one right in the sketch and you hear it at once, so do not also ask it in the chat. Changes they want come in the chat. Fill in your best guess; where something is really still the team's to decide, give that point, rules row or screen part (type open) an open: what is still open, named in two to four words ("Delivery time", "Who gets the text"), never the question itself. The board only marks the spot; the question is asked once, in the chat with the ask tool (one at a time), and you redraw with their answer. The team can also press Looks right on the drawing.`,
    input: {
      title: z.string().min(1).max(80).describe("What it shows, a few words."),
      drawing: drawingSchema,
      way: z
        .enum(WAYS)
        .optional()
        .describe(
          "A, B or C when this sketch is one of a few really different ways side by side: the team picks one on the board.",
        ),
      ...FROM,
    },
    act: (a) => {
      return {
        act: "drawing",
        title: String(a.title),
        drawing: drawingSchema.parse(a.drawing),
        ...(typeof a.way === "string" ? { way: a.way as Way } : {}),
        ...fromOf(a),
      };
    },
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
    ...(act.way ? { way: act.way } : {}),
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
  return { board: withThing(board, next), said: `Redrew ${act.id}.` };
}

// One way picked: it is agreed, the other ways still open are set aside.
function wayPicked(
  board: Board,
  thing: DrawingThing,
): { board: Board; said: string } {
  if (!thing.way) throw new Refused(`${thing.id} is not one of the ways.`);
  const things = board.things.map((one) => {
    if (one.kind !== "drawing" || !one.way) return one;
    if (one.id === thing.id) {
      const picked: DrawingThing = { ...one, reaction: "yes" };
      delete picked.aside;
      return picked;
    }
    return one.reaction === "yes"
      ? { ...one, aside: true, reaction: undefined }
      : { ...one, aside: true };
  });
  return { board: { ...board, things }, said: `Picked way ${thing.way}.` };
}

// Ways side by side that wait for the team to pick one: none picked yet.
export function waysWaiting(board: Board): string | null {
  const ways = board.things.filter(
    (one) => one.kind === "drawing" && one.way && !one.aside,
  );
  if (ways.length < 2) return null;
  if (ways.some((one) => one.kind === "drawing" && one.reaction === "yes"))
    return null;
  return "the ways side by side";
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
  const screen = screenOf(drawing, act.screen ?? 0);
  const part = screen?.parts[act.part];
  if (!screen || !part) throw new Refused(`${act.id} has no such part.`);
  if (!part.choices?.includes(act.picked))
    throw new Refused("Pick one of the part's answers.");
  const which = drawing.form === "screens" ? " (" + screen.screen + ")" : "";
  return `On “${title}”${which}, “${partName(part)}”: ${act.picked}.`;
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
