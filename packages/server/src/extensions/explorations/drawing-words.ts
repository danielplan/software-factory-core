// A drawing on the board in a line or two, as the kobold reads the board
// (drawings.ts has its tools and acts).

import type { Drawing, Thing } from "@software-factory/core";

import { labelsOf, openSpots } from "./drawing-html.ts";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;

// The drawing in a line or two, as the kobold reads the board.
export function drawingLine(head: string, thing: DrawingThing): string {
  const said = thing.reaction ? ` The team said: ${thing.reaction}.` : "";
  const way = wayWords(thing);
  if (way)
    return `${head}: ${thing.title} (${thing.technical ? "technical way" : "way"} ${thing.way ?? ""}, ${way})${thing.aside ? "" : ": " + drawingWords(thing.drawing)}`;
  const own =
    thing.drawing.form === "html" && thing.drawing.interactive
      ? ", interactive"
      : "";
  return `${head}: ${thing.title} (${thing.drawing.form}${own}): ${drawingWords(thing.drawing)}${said}${sentWords(thing)}`;
}

// What the team sent from an interactive sketch.
export function sentWords(thing: DrawingThing): string {
  return thing.sent ? ` The team sent: ${thing.sent.words}.` : "";
}

export function drawingWords(drawing: Drawing): string {
  switch (drawing.form) {
    case "html":
      return htmlWords(drawing);
    case "storyboard":
      return drawing.panels
        .map((p) => `${p.when}: ${p.text}${openWords(p.open)}`)
        .join(" / ");
    case "timeline":
      return drawing.points
        .map((p) => `${p.at}: ${p.text}${openWords(p.open)}`)
        .join(" / ");
    case "rules":
      return drawing.rows
        .map((r) => `${r.when} → ${r.then || "OPEN"}${openWords(r.open)}`)
        .join(" / ");
    case "message":
      return `${drawing.channel} to ${drawing.to}${drawing.subject ? " “" + drawing.subject + "”" : ""}: ${drawing.body}`;
    case "screen":
      return screenWords(drawing);
    case "screens":
      return drawing.screens
        .map((one) => screenWords(one) + (one.then ? " → " + one.then : ""))
        .join(" / ");
    case "before-after":
      return `before: ${drawing.before.join("; ")}; after: ${drawing.after.join("; ")}`;
    case "data":
      return drawing.things
        .map(
          (t) =>
            `${t.name} (${t.fields.map((f) => f.name + (f.new ? " NEW" : "")).join(", ")})`,
        )
        .join("; ");
    case "play":
      return drawing.steps.map((s) => `${s.scene}: ${s.says}`).join(" / ");
  }
}

// A drawing in HTML or SVG: its labels, the spots still open, and Doodle's
// words below it.
function htmlWords({ html, note }: Extract<Drawing, { form: "html" }>): string {
  const open = openSpots(html).map((one) => ` [OPEN: ${one}]`);
  const below = note ? ` (Doodle's note below: ${note})` : "";
  return `${labelsOf(html).join(" | ")}${open.join("")}${below}`;
}

type Screen = Extract<Drawing, { form: "screen" }>;

// A screen in words: its name, then each part as type and words.
function screenWords(screen: Pick<Screen, "screen" | "parts">): string {
  const parts = screen.parts.map((part) => {
    const words = [part.label, part.text, ...(part.items ?? []), part.meta]
      .filter(Boolean)
      .join(", ");
    return `${part.type}${words ? " " + words : ""}${openWords(part.open)}`;
  });
  return `${screen.screen}: ${parts.join(" | ")}`;
}

// A spot still open, with what is open.
function openWords(open: string | undefined) {
  return open ? ` [OPEN: ${open}]` : "";
}

// One of the ways side by side: picked, set aside, or still to pick.
function wayWords(thing: DrawingThing): string | null {
  if (!thing.way) return null;
  if (thing.aside) return "set aside: not picked";
  return thing.reaction === "yes"
    ? "picked: work on this one"
    : "not picked yet";
}
