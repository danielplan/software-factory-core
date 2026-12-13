// What Doodle hears of the Expert, with the team's next words (it takes no
// turn for it): a point it posted, what the team did with it, and what the
// Expert changed on the board for it.

import type { ExpertPoint, ExpertWork } from "@software-factory/core";

import { madeOf } from "./expert-work.ts";

// A point the Expert posted in the chat.
export function pointNote(what: string, point: ExpertPoint): string {
  const asked = point.asked ? `, asked "${point.asked}",` : "";
  const change = point.change
    ? `; it would change: ${point.change}`
    : "; it is a remark, with nothing for it to change";
  return [
    `the Expert${asked} posted in the chat (${point.area}): ${what} → ${point.todo}${change}.`,
    "The team decides with Do it, Leave it or Why?:",
    "do not repeat the point, and do not make its change yourself.",
    "When it depends on an idea the team may not know,",
    "explain that idea on the board with a concept card (explain_concept)",
  ].join(" ");
}

// The team kept a point as it is.
export function keptNote(what: string, point: ExpertPoint): string {
  const reason = point.reason ? ` (why: ${point.reason})` : "";
  return `the team left the Expert's point "${what}" as it is${reason}; when it is about tech or the product, write it on the plan card's part as a decision taken knowingly, without changing the plan otherwise`;
}

// The things the Expert touched (not arrows).
function touched(work: readonly ExpertWork[]): ExpertWork[] {
  return work.filter((one) => one.thing && one.act !== "remove");
}

// The quiet line in the chat, as plain words (the page words it itself).
export function changedNote(work: readonly ExpertWork[]): string {
  const count = madeOf(work).filter((one) => one.thing).length;
  return `The Expert changed ${String(count)} ${count === 1 ? "thing" : "things"} on the board.`;
}

const DID: Record<ExpertWork["act"], string> = {
  add: "added",
  change: "changed",
  remove: "took off",
  link: "linked",
  unlink: "unlinked",
  prototype: "asked you to build a change to prototype",
};

// The team pressed Do it, and the Expert did it: what, so Doodle does not
// do it again.
export function doneNote(what: string, work: readonly ExpertWork[]): string {
  const made = madeOf(work);
  const did = made.map((one) => {
    const what = one.kind ? ` (${one.kind} “${one.name}”)` : "";
    return `${DID[one.act]} ${one.thing ?? one.name}${what}`;
  });
  return `the team pressed Do it on the Expert's point "${what}", and the Expert made the change itself: ${did.join("; ")}. It labelled ${String(touched(made).length)} things on the board, which the team keeps or undoes from the label. Do not redo it or pass it on; build on it`;
}

// The team undid one of the Expert's changes, or kept it.
export function decidedNote(
  how: "kept" | "undone",
  work: ExpertWork,
  what: string,
): string {
  return `the team ${how === "kept" ? "kept" : "undid"} the Expert's change to ${work.kind ?? "thing"} ${work.thing ?? work.name} (its point "${what}")${how === "undone" ? ": it is as it was; do not make that change again" : ""}`;
}
