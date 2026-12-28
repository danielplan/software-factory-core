// What passes between a look and who it is for: what a person asked, what the
// page shows meanwhile, the box's words and what Doodle is told.

import {
  type ExpertFinding,
  type ExpertNote,
  noteOf,
} from "@software-factory/core";

import type { Review } from "./expert-review.ts";

// What the page shows while it looks because somebody asked, or before what
// they'll get. Looking along shows nothing.
export type Looking = {
  kind: "plan" | "talk" | "card" | "question";
  title?: string;
  thing?: string;
  ask?: string;
};

// Where a person asked it from.
export type AskedBy = {
  words: string;
  // Under Doodle's question: it only says what it thinks.
  ask?: string;
  // On a card of the board, or at a part of the plan: its title.
  thing?: string;
  title?: string;
};

// A look's findings as kept; null when it could not look.
export type Found = {
  findings: ExpertFinding[];
  say: NonNullable<Review>["say"];
} | null;

// The box's words when it says something: nothing in it when it could not
// look, which the page words itself.
export function thoughtOf(found: Found): ExpertNote {
  const finding = found?.findings[0];
  if (finding) return noteOf(finding);
  return found?.say ?? { title: "", what: "", why: "" };
}

export function lookingFor(asked: AskedBy): Looking {
  if (asked.ask) return { kind: "question", ask: asked.ask };
  if (asked.thing)
    return {
      kind: "card",
      thing: asked.thing,
      ...(asked.title ? { title: asked.title } : {}),
    };
  return asked.title ? { kind: "card", title: asked.title } : { kind: "talk" };
}

// What Doodle is told of what was found.
export function forDoodle(findings: ExpertFinding[]): string {
  return [
    "A real choice: ask it with `ask`, naming its `finding`, in a short question: the box already shows what it noticed. One clear answer: fix it, say so in a line, and name it in `ready`'s `settled`. No longer fits: leave it.",
    ...findings.map((one) =>
      [
        `${one.id} (${one.kind}) ${one.title}.`,
        `What it noticed: ${one.what}`,
        ...(one.todo ? [`What it would do: ${one.todo}`] : []),
        ...(one.on ? [`On the board: ${one.on}`] : []),
      ].join(" "),
    ),
  ].join("\n");
}
