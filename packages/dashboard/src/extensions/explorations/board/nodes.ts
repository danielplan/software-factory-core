// The board's things and arrows as the drawing library (React Flow) takes
// them: each thing a node, drawn at its kind's width, where a person put it
// or where the layout puts it; each arrow an edge with its short label, green
// into an agreed prototype, meeting each thing on the side facing the other. Plain rules, so they are checked.

import type { TFunction } from "i18next";
import type { Edge, Node } from "@xyflow/react";

import type { ExplorationPage } from "../../../api/client.ts";
import { ENGLISH } from "../../../i18n/messages.ts";
import {
  ideaCardId,
  laneOfIdea,
  placeOfCard,
  thingIdOf,
} from "./idea-cards.ts";
import { foldedCards } from "./away.ts";
import { laneOf } from "./lane.ts";
import { laneWidth } from "./lane-size.ts";
import { runsApp } from "../running.ts";

export type Thing = ExplorationPage["board"]["things"][number];

export type ThingData = {
  thing: Thing;
  page: ExplorationPage;
  // The kobold points at it.
  pointed: boolean;
  // A person attached it to their next words.
  attached: boolean;
  // Placed by the layout (false until then: drawn invisibly, to be
  // measured first).
  placed: boolean;
  // A card of one idea compared (idea-cards.ts): which idea, and whether it
  // is the first card, with the path the team came from.
  idea?: { key: string; first: boolean };
};
export type ThingNode = Node<ThingData, Thing["kind"]>;

// One of the ways of one choice still to pick: a drawing with its way (A to
// D) not agreed yet. The board lays them out itself, in one column
// (group-layout.ts); the one picked stays as it is, a baseline.
export const isOpenWay = (thing: Thing) =>
  thing.kind === "drawing" &&
  thing.way !== undefined &&
  thing.reaction !== "yes";

// What the team put on the board themselves is drawn on the board's own
// layer (mine/), not as cards the layout places: their notes, their links,
// sketch cards and the pen marks on cards. Doodle's links are laid out.
export function onLayer(thing: Thing): boolean {
  return (
    (thing.kind === "link" && thing.by === "person") ||
    thing.kind === "sketch" ||
    thing.kind === "mark" ||
    (thing.kind === "note" && thing.by === "person")
  );
}

// What the person put on the board as a card themselves (a picture or a
// file dropped where they wanted it) lies over the layout: it is not laid out with the
// rest, so adding it moves nothing else and the view stays where it is.
export const ownedByPerson = (n: ThingNode) =>
  n.data.thing.by === "person" &&
  n.data.thing.place !== null &&
  droppedCard(n.data.thing);

// A card a person dropped onto the board: a picture or any other file.
export const droppedCard = (thing: Thing) =>
  thing.kind === "picture" || thing.kind === "file";

// A kind's width on the board; none for a diagram or a drawing in HTML or
// SVG, whose cards size themselves to what they show (diagram-size.ts,
// sketch-widths.ts).
const FIXED_WIDTHS: Partial<Record<Thing["kind"], number>> = {
  concept: 280,
  picture: 300,
  file: 280,
  link: 300,
  // A sticky note.
  note: 176,
};

// Forms drawn side by side are wider; a flow of screens is as wide as its
// phones and the arrows between them; a computer screen is wide.
const WIDE_FORMS = new Set(["storyboard", "rules", "before-after", "data"]);

function drawingWidth(drawing: Extract<Thing, { kind: "drawing" }>["drawing"]) {
  if (drawing.form === "html") return undefined;
  if (drawing.form === "screens") {
    const columns = drawing.screens.reduce(
      (sum, one) => sum + (one.device === "desktop" ? 300 : 220),
      0,
    );
    return 28 + columns + (drawing.screens.length - 1) * 72;
  }
  if (drawing.form === "screen" && drawing.device === "desktop") return 520;
  return WIDE_FORMS.has(drawing.form) ? 440 : 300;
}

export function widthOf(thing: Thing): number | undefined {
  switch (thing.kind) {
    case "prototype":
      // As wide as its lane of versions.
      return laneWidth(laneOf(thing, ""), thing.screen);
    case "diagram":
    case "card":
      return undefined;
    case "choice":
      // With its trade-offs, a column per option beside the points' labels.
      return thing.points?.length
        ? Math.min(680, 110 + 150 * thing.options.length)
        : 260;
    case "drawing":
      return drawingWidth(thing.drawing);
    default:
      return FIXED_WIDTHS[thing.kind] ?? 240;
  }
}

// What the layout depends on for one thing: its size (to the nearest few
// pixels), whether a person placed it, and its group.
export function shapeOf(node: ThingNode): string {
  const round = (value: number | undefined) =>
    value === undefined ? -1 : Math.round(value / 8) * 8;
  const { place, group } = node.data.thing;
  return `${node.id}:${String(round(node.measured?.width))}x${String(round(node.measured?.height))}:${place ? "fixed" : (group ?? "")}`;
}

export function nodesOf(
  page: ExplorationPage,
  earlier: ThingNode[],
  marks: { pointed: string | null; attached: string[]; unfolded?: string[] },
): ThingNode[] {
  const before = new Map(earlier.map((node) => [node.id, node]));
  // The idea card only once it is said: a new exploration opens on an
  // empty canvas.
  const folded = foldedCards(page.board.things, marks.unfolded ?? []);
  const drawn = page.board.things.filter(
    (thing) =>
      !folded.has(thing.id) &&
      !(thing.kind === "idea" && unsaid(page)) &&
      !onLayer(thing) &&
      !foldedAway(thing),
  );
  return drawn.flatMap((one) =>
    cardsOf(one, page.exploration.id).map(({ id, thing, width, idea }) => {
      const was = before.get(id);
      return {
        id,
        type: thing.kind,
        position: thing.place ?? was?.position ?? { x: 0, y: 0 },
        ...(width === undefined ? {} : { width }),
        data: {
          thing,
          page,
          pointed: marks.pointed === one.id,
          attached: marks.attached.includes(one.id),
          placed: thing.place !== null || (was?.data.placed ?? false),
          ...(idea ? { idea } : {}),
        },
        // What is inside takes the mouse; a thing is dragged by its bar (a
        // sticky note anywhere).
        ...(thing.kind === "note" ? {} : { dragHandle: ".thing-handle" }),
        ...(was?.measured ? { measured: was.measured } : {}),
      };
    }),
  );
}

type Card = {
  id: string;
  thing: Thing;
  width: number | undefined;
  idea?: { key: string; first: boolean };
};

// The cards a thing is drawn as: itself, or a prototype comparing ideas as
// one card per idea, together in a group named after it (idea-cards.ts).
function cardsOf(thing: Thing, exploration: string): Card[] {
  if (thing.kind !== "prototype")
    return [{ id: thing.id, thing, width: widthOf(thing) }];
  const lane = laneOf(thing, exploration);
  if (lane.variants.length < 2)
    return [{ id: thing.id, thing, width: widthOf(thing) }];
  const widths = lane.variants.map((key, at) =>
    laneWidth(laneOfIdea(lane, key, at === 0), thing.screen),
  );
  return lane.variants.map((key, at) => ({
    id: ideaCardId(thing.id, key),
    thing: {
      ...thing,
      group: thing.group ?? thing.name,
      place: thing.place ? placeOfCard(thing.place, widths, at) : null,
    },
    width: widths[at],
    idea: { key, first: at === 0 },
  }));
}

// Where a dropped card puts its thing: an idea's card moves its prototype,
// to where its first card then stands.
export function movedTo(node: {
  id: string;
  position: { x: number; y: number };
  data?: ThingData;
}): { id: string; x: number; y: number } {
  const id = thingIdOf(node.id);
  const { x, y } = node.position;
  const thing = node.data?.page.board.things.find((one) => one.id === id);
  if (!thing || !node.data?.page || id === node.id) return { id, x, y };
  const cards = cardsOf(thing, node.data.page.exploration.id);
  const at = cards.findIndex((card) => card.id === node.id);
  const widths = cards.map((card) => card.width ?? 0);
  const before = placeOfCard({ x: 0, y: 0 }, widths, Math.max(0, at)).x;
  return { id, x: x - before, y };
}

// The cards an arrow meets: an idea card each when its end is a prototype
// comparing ideas, else the thing itself.
function endsOf(id: string, page: ExplorationPage): string[] {
  const thing = page.board.things.find((one) => one.id === id);
  if (thing?.kind !== "prototype") return [id];
  const { variants } = laneOf(thing, page.exploration.id);
  return variants.length < 2
    ? [id]
    : variants.map((key) => ideaCardId(id, key));
}

// A way older boards folded away when another was picked: a way not picked
// is removed now, so such a way is not drawn.
const foldedAway = (thing: Thing) =>
  thing.kind === "drawing" && thing.aside === true;

// The idea is not said yet and nothing points to or from its card.
function unsaid(page: ExplorationPage): boolean {
  return (
    !page.exploration.idea &&
    !page.board.links.some((link) => link.from === "idea" || link.to === "idea")
  );
}

export function edgesOf(
  page: ExplorationPage,
  unfolded: string[] = [],
): Edge[] {
  const agreed = new Set(
    page.board.things
      .filter((thing) => runsApp(thing) && thing.agreed)
      .map((thing) => thing.id),
  );
  const folded = foldedCards(page.board.things, unfolded);
  const links = page.board.links.filter(
    (link) => !folded.has(link.from) && !folded.has(link.to),
  );
  return links.flatMap((link) => {
    const colour = agreed.has(link.to) ? "#12a594" : "#b6bccb";
    // Ideas compared: one arrow, into the first card of their group (one
    // into each would cross the first card and read as one idea leading to
    // the next).
    const source = endsOf(link.from, page)[0] ?? link.from;
    const ends = endsOf(link.to, page);
    const split = ends.length > 1;
    return [
      {
        id: link.id,
        source,
        target: ends[0] ?? link.to,
        // Meets each thing on the side facing the other (floating-edge.tsx).
        type: "floating",
        // Into the ideas' group, the arrow needs no label: the cards say it.
        ...(link.label && !split ? { label: link.label } : {}),
        style: { stroke: colour, strokeWidth: 1.5 },
        markerEnd: { type: "arrowclosed" as const, color: colour },
      },
    ];
  });
}

// A thing's name in a few words, for the chips of what is attached.
export function nameOf(thing: Thing, kinds: TFunction = ENGLISH): string {
  switch (thing.kind) {
    case "idea":
      return kinds("explore.kinds.idea");
    case "heard":
      return kinds("explore.kinds.heard");
    case "note":
      return thing.text;
    case "prototype":
      return `${thing.key}: ${thing.name}`;
    case "sketch":
    case "mark":
      return kinds(`explore.kinds.${thing.kind}`);
    default:
      return thing.title;
  }
}
