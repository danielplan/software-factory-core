// Lays out a board by topic: the things of one group are packed together
// (ELK's rectangle packing, close to a square, in their order), each group
// becomes one box with room for its title, and the groups and the loose
// things are then laid out along their arrows (layout.ts). An arrow into a
// group's thing counts as an arrow into the group. Boxes a person placed
// stay where they are (around-placed.ts) and are never in a group's box.
// The ways of one choice (a way drawn side by side with others) are laid out
// by the board itself, never by where they were drawn: in one row, or in
// one column when the row does not fit the board's width, with no frame.

import { aroundPlaced } from "./around-placed.ts";
import { arrange, type Box } from "./layout.ts";
import { layoutKernel } from "./layout-kernel.ts";

type Point = { x: number; y: number };

export type GroupedBox = Box & {
  group?: string;
  // One of the ways of one choice (a drawing with its way).
  ways?: boolean;
  // Where a person put it.
  place?: Point | null;
};

export type Frame = {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

// Room inside a group's frame: around its things, and above them for its
// title.
export const FRAME = { pad: 20, title: 48, gap: 16 };

// Room between the ways, and how far the view may zoom out to see a row of
// them whole.
const WAY_GAP = 24;
const ROW_ZOOM = 0.5;
const WIDE_BOARD = 2000;

// How wide a row of ways may be for a board of this width (pixels; none
// known yet, a wide one), to the nearest hundred so a window dragged by a
// pixel lays nothing out again.
export function roomForRow(boardWidth?: number): number {
  if (!boardWidth) return WIDE_BOARD;
  return Math.round(boardWidth / ROW_ZOOM / 100) * 100;
}

type Packed = {
  places: Map<string, Point>;
  width: number;
  height: number;
};

// The ways of one choice in one row, top aligned, in their order; when the
// row is wider than the room, one column instead, left aligned.
function rowOf(boxes: Box[], room: number): Packed {
  const gaps = WAY_GAP * Math.max(0, boxes.length - 1);
  const across = boxes.reduce((sum, box) => sum + box.width, 0) + gaps;
  const inRow = across <= room;
  const places = new Map<string, Point>();
  let end = 0;
  for (const box of boxes) {
    places.set(box.id, inRow ? { x: end, y: 0 } : { x: 0, y: end });
    end += (inRow ? box.width : box.height) + WAY_GAP;
  }
  const most = (side: (box: Box) => number) => Math.max(0, ...boxes.map(side));
  return {
    places,
    width: inRow ? across : most((box) => box.width),
    height: inRow ? most((box) => box.height) : end - WAY_GAP,
  };
}

// The things of one group, packed: where each goes from the group's
// corner, and how big they are together.
async function pack(boxes: Box[]): Promise<Packed> {
  const graph = await (
    await layoutKernel()
  ).layout({
    id: "group",
    layoutOptions: {
      "elk.algorithm": "rectpacking",
      "elk.aspectRatio": "1.4",
      "elk.spacing.nodeNode": String(FRAME.gap),
      "elk.padding": "[top=0,left=0,bottom=0,right=0]",
    },
    children: boxes.map((box) => ({ ...box })),
  });
  const children = graph.children ?? [];
  const places = new Map<string, Point>(
    children.map((child) => [child.id, { x: child.x ?? 0, y: child.y ?? 0 }]),
  );
  const edge = (side: (child: (typeof children)[number]) => number) =>
    Math.max(0, ...children.map(side));
  return {
    places,
    width: edge((child) => (child.x ?? 0) + child.width),
    height: edge((child) => (child.y ?? 0) + child.height),
  };
}

export const frameId = (title: string) => `group:${title}`;

// The ways' row stands for them in the layout, as a group does, without a
// frame.
const WAYS = "ways:";

// The groups, in the order their first thing comes.
function groupsOf(boxes: GroupedBox[]): Map<string, Box[]> {
  const groups = new Map<string, Box[]>();
  for (const box of boxes) {
    if (!box.group || box.place || box.ways) continue;
    groups.set(box.group, [...(groups.get(box.group) ?? []), box]);
  }
  return groups;
}

// The arrows between the top-level boxes: a group's things stand for their
// group; arrows inside one group, and twice the same, are left out.
function topArrows(
  arrows: { id: string; source: string; target: string }[],
  owner: (id: string) => string,
) {
  const seen = new Set<string>();
  return arrows.flatMap((arrow) => {
    const source = owner(arrow.source);
    const target = owner(arrow.target);
    const key = `${source}>${target}`;
    if (source === target || seen.has(key)) return [];
    seen.add(key);
    return [{ id: arrow.id, source, target }];
  });
}

// The frames of the groups, and each group's things placed inside theirs
// (into `places`, which loses the frames' own ids).
function framed(
  packed: Map<string, Packed>,
  top: Box[],
  at: Map<string, Point>,
  places: Map<string, Point>,
): Frame[] {
  const frames: Frame[] = [];
  for (const [title, one] of packed) {
    const id = frameId(title);
    const corner = at.get(id) ?? { x: 0, y: 0 };
    const size = top.find((box) => box.id === id);
    frames.push({
      id,
      title,
      ...corner,
      width: size?.width ?? 0,
      height: size?.height ?? 0,
    });
    for (const [thing, inner] of one.places)
      places.set(thing, {
        x: corner.x + FRAME.pad + inner.x,
        y: corner.y + FRAME.title + inner.y,
      });
    places.delete(id);
  }
  return frames;
}

// The ways of one choice, laid out as one row (or column) that stands for
// them: none when there are none (or a person placed them).
function wayRowOf(boxes: GroupedBox[], room: number) {
  const ways = boxes.filter((box) => box.ways && !box.place);
  return { ids: ways.map((box) => box.id), row: rowOf(ways, room) };
}

// Where each box's top left corner goes, and the frames of the groups.
export async function arrangeGroups(
  boxes: GroupedBox[],
  arrows: { id: string; source: string; target: string }[],
  room = WIDE_BOARD,
): Promise<{ places: Map<string, Point>; frames: Frame[] }> {
  const groups = groupsOf(boxes);
  const packed = new Map<string, Packed>();
  for (const [title, inside] of groups) packed.set(title, await pack(inside));
  const ownerOf = new Map<string, string>();
  for (const [title, inside] of groups)
    for (const box of inside) ownerOf.set(box.id, frameId(title));
  const ways = wayRowOf(boxes, room);
  for (const id of ways.ids) ownerOf.set(id, WAYS);
  const owner = (id: string) => ownerOf.get(id) ?? id;
  const top: Box[] = [
    ...boxes.filter((box) => !ownerOf.has(box.id)),
    ...[...packed].map(([title, one]) => ({
      id: frameId(title),
      width: Math.max(one.width + 2 * FRAME.pad, 200),
      height: one.height + FRAME.pad + FRAME.title,
    })),
    ...(ways.ids.length > 0
      ? [{ id: WAYS, width: ways.row.width, height: ways.row.height }]
      : []),
  ];
  const laidOut = await arrange(top, topArrows(arrows, owner));
  const placed = new Map(
    boxes.flatMap((box) => (box.place ? [[box.id, box.place] as const] : [])),
  );
  const at = aroundPlaced(top, laidOut, placed);
  const places = new Map(at);
  const frames = framed(packed, top, at, places);
  const corner = at.get(WAYS) ?? { x: 0, y: 0 };
  for (const [way, inner] of ways.row.places)
    places.set(way, { x: corner.x + inner.x, y: corner.y + inner.y });
  places.delete(WAYS);
  return { places, frames };
}
