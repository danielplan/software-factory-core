// The question in the chat that a thing of the board shows (decision 0110):
// the board reads the same record the chat does. A thing that waits for the
// team has a blue ring and says so; once answered it says that.

import type { ExplorationPage } from "@/api/client";

import type { Thing, ThingNode } from "./nodes";
import { isQuestion } from "../../../../../core/src/kobble/ask.ts";

export type Waiting = "waiting" | "answered";

// The last question naming the thing, if one does.
export function questionOf(page: ExplorationPage, thing: string) {
  return page.talk.messages
    .map((one) => one.ask)
    .findLast((ask) => ask && isQuestion(ask) && ask.shows?.includes(thing));
}

export const waitingWords = {
  waiting: "explore.board.waitingForYou",
  answered: "explore.board.answered",
} as const;

type DrawingThing = Extract<Thing, { kind: "drawing" }>;

// What shows a question: a sketch with its own control until something was
// sent, and ways the chat asks about until one is picked.
export function waitingOf(
  page: ThingNode["data"]["page"],
  thing: DrawingThing,
): Waiting | undefined {
  const asked = questionOf(page, thing.id);
  const interactive = isInteractive(thing);
  if (!interactive && !asked) return undefined;
  if (interactive) return sketchDone(asked, thing) ? "answered" : "waiting";
  return thing.reaction === "yes" || thing.ownWords ? "answered" : "waiting";
}

// A sketch asked about is done once that question is, also when it was sent
// for an earlier one.
const sketchDone = (
  asked: ReturnType<typeof questionOf>,
  thing: DrawingThing,
) =>
  asked
    ? Boolean(asked.answered)
    : Boolean(thing.sent) || Boolean(thing.ownWords);

export function isOpen(
  page: ThingNode["data"]["page"],
  thing: string,
): boolean {
  const asked = questionOf(page, thing);
  return asked !== undefined && !asked.answered;
}

export const isInteractive = (thing: DrawingThing) =>
  thing.drawing.form === "html" && thing.drawing.interactive === true;
