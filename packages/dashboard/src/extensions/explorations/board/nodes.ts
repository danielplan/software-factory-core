// The board's things and arrows as the drawing library (React Flow) takes
// them: each thing a node, drawn at its kind's width, where a person put it
// or where the layout puts it; each arrow an edge with its short label, green
// into an agreed prototype, meeting each thing on the side facing the other. Plain rules, so they are checked.

import type { TFunction } from "i18next";
import type { Edge, Node } from "@xyflow/react";

import type { ExplorationPage } from "../../../api/client.ts";
import { ENGLISH } from "../../../i18n/messages.ts";
import { laneOf } from "./lane.ts";
import { laneWidth } from "./lane-size.ts";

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
};
export type ThingNode = Node<ThingData, Thing["kind"]>;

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

// A kind's width on the board; none for a diagram, whose card sizes itself
// to its picture (diagram-size.ts).
export function widthOf(thing: Thing): number | undefined {
  switch (thing.kind) {
    case "prototype":
      // As wide as its lane of versions.
      return laneWidth(laneOf(thing, ""), thing.screen);
    case "diagram":
      return undefined;
    case "concept":
      return 280;
    case "picture":
      return 300;
    case "file":
      return 280;
    case "link":
      return 300;
    case "choice":
      // With its trade-offs, a column per option beside the points' labels.
      return thing.points?.length
        ? Math.min(680, 110 + 150 * thing.options.length)
        : 260;
    case "note":
      // A sticky note.
      return 176;
    default:
      return 240;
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
  marks: { pointed: string | null; attached: string[] },
): ThingNode[] {
  const before = new Map(earlier.map((node) => [node.id, node]));
  // The problem only once it is said, and the goal with it (or once Doodle
  // asked about it): a new exploration opens on an empty canvas.
  const drawn = page.board.things.filter(
    (thing) =>
      !(thing.kind === "problem" && unsaid(page)) &&
      !(thing.kind === "goal" && unsaid(page) && !goalSaid(page)) &&
      !onLayer(thing),
  );
  return drawn.map((thing) => {
    const was = before.get(thing.id);
    const width = widthOf(thing);
    return {
      id: thing.id,
      type: thing.kind,
      position: thing.place ?? was?.position ?? { x: 0, y: 0 },
      ...(width === undefined ? {} : { width }),
      data: {
        thing,
        page,
        pointed: marks.pointed === thing.id,
        attached: marks.attached.includes(thing.id),
        placed: thing.place !== null || (was?.data.placed ?? false),
      },
      // What is inside takes the mouse; a thing is dragged by its bar (a
      // sticky note anywhere).
      ...(thing.kind === "note" ? {} : { dragHandle: ".thing-handle" }),
      ...(was?.measured ? { measured: was.measured } : {}),
    };
  });
}

// The problem is not said yet and nothing points to or from it.
function unsaid(page: ExplorationPage): boolean {
  return (
    !page.exploration.problem &&
    !page.board.links.some(
      (link) => link.from === "problem" || link.to === "problem",
    )
  );
}

// Doodle asked about the goal, or someone said it.
function goalSaid(page: ExplorationPage): boolean {
  const goal = page.exploration.goal;
  return Boolean(goal?.text || goal?.asked);
}

export function edgesOf(page: ExplorationPage): Edge[] {
  const agreed = new Set(
    page.board.things
      .filter((thing) => thing.kind === "prototype" && thing.agreed)
      .map((thing) => thing.id),
  );
  return page.board.links.map((link) => {
    const colour = agreed.has(link.to) ? "#12a594" : "#b6bccb";
    return {
      id: link.id,
      source: link.from,
      target: link.to,
      // Meets each thing on the side facing the other (floating-edge.tsx).
      type: "floating",
      ...(link.label ? { label: link.label } : {}),
      style: { stroke: colour, strokeWidth: 1.5 },
      markerEnd: { type: "arrowclosed" as const, color: colour },
    };
  });
}

// A thing's name in a few words, for the chips of what is attached.
export function nameOf(thing: Thing, kinds: TFunction = ENGLISH): string {
  switch (thing.kind) {
    case "problem":
      return kinds("explore.kinds.problem");
    case "goal":
      return kinds("explore.kinds.goal");
    case "heard":
      return kinds("explore.kinds.heard");
    case "note":
      return thing.text;
    case "prototype":
      return `${thing.key} · ${thing.name}`;
    case "sketch":
    case "mark":
      return kinds(`explore.kinds.${thing.kind}`);
    default:
      return thing.title;
  }
}
