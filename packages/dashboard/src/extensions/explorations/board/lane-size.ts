// Where each version of a prototype's lane (lane.ts) goes inside its frame:
// columns left to right, as wide as their widest box (a live tip is wider
// than an earlier version's picture), rows top to bottom, as tall as their
// tallest; the stub of the folded versions first. The lines run from the
// right of a box into the left of the next, a step down where a row forks
// off. The choice's arrow meets the version the variants fork from. Plain
// numbers, so they are checked. A phone app's boxes are narrow and tall,
// its screen a phone's (screen-kind.ts).

import type { Lane } from "./lane.ts";
import type { ScreenKind } from "./screen-kind.ts";

export type Rect = { x: number; y: number; width: number; height: number };

// An earlier version, a live tip, the stub; the room between them.
export const BOX = { width: 196, height: 212 };
export const TIP = { width: 492, height: 372 };
// On a phone's screen: the phone (207 × 434) and the lines around it.
export const PHONE_BOX = { width: 196, height: 250 };
export const PHONE_TIP = { width: 280, height: 530 };
const SIZES = {
  desktop: { box: BOX, tip: TIP },
  phone: { box: PHONE_BOX, tip: PHONE_TIP },
};
export const STUB = { width: 92, height: 120 };
export const GAP = { x: 36, y: 20 };
// How far down a box its line comes in and goes out.
export const LINE_Y = 56;
// The frame's padding and border around the lane, on each side.
export const FRAMED = 26;

export type LaneSize = {
  at: Map<string, Rect>;
  width: number;
  height: number;
  // The line paths, from box to box.
  paths: { key: string; d: string }[];
  // Where the choice's arrow comes in: right of the fork's version.
  fork: { x: number; y: number } | null;
};

// Each column's width and each row's height.
function tracksOf(lane: Lane, sizes: (live: boolean) => typeof BOX) {
  const widths: number[] = [];
  const heights: number[] = [];
  for (const box of lane.boxes) {
    const size = sizes(box.live);
    widths[box.col] = Math.max(widths[box.col] ?? 0, size.width);
    heights[box.lane] = Math.max(heights[box.lane] ?? 0, size.height);
  }
  if (lane.folded.length > 0) {
    widths[0] = Math.max(widths[0] ?? 0, STUB.width);
    heights[0] = Math.max(heights[0] ?? 0, STUB.height);
  }
  return { widths, heights };
}

export function laneSize(lane: Lane, screen: ScreenKind = "desktop"): LaneSize {
  const stub = lane.folded.length > 0;
  const sizes = (live: boolean) =>
    live ? SIZES[screen].tip : SIZES[screen].box;
  const { widths, heights } = tracksOf(lane, sizes);
  const xs = offsets(widths, GAP.x);
  const ys = offsets(heights, GAP.y);
  const at = new Map<string, Rect>();
  for (const box of lane.boxes)
    at.set(box.id, {
      x: xs[box.col] ?? 0,
      y: ys[box.lane] ?? 0,
      ...sizes(box.live),
    });
  if (stub) at.set("stub", { x: 0, y: 0, ...STUB });
  const paths = lane.lines.flatMap((line) => {
    const a = at.get(line.from);
    const b = at.get(line.to);
    return a && b ? [{ key: `${line.from}>${line.to}`, d: pathOf(a, b) }] : [];
  });
  const forkAt = lane.fork ? at.get(lane.fork) : undefined;
  return {
    at,
    width: total(widths, GAP.x),
    height: total(heights, GAP.y),
    paths,
    fork: forkAt
      ? { x: forkAt.x + forkAt.width + GAP.x / 2, y: forkAt.y + LINE_Y }
      : null,
  };
}

// Where each column (or row) starts, a gap between each two.
function offsets(sizes: number[], gap: number): number[] {
  const starts: number[] = [];
  let at = 0;
  for (let one = 0; one < sizes.length; one++) {
    starts[one] = at;
    at += (sizes[one] ?? 0) + gap;
  }
  return starts;
}

function total(sizes: number[], gap: number): number {
  return (
    sizes.reduce((sum, one) => sum + one, 0) +
    gap * Math.max(0, sizes.length - 1)
  );
}

// From the right of one box into the left of the next: straight on one
// row, else across half the gap, down (or up) and on.
function pathOf(a: Rect, b: Rect): string {
  const x1 = a.x + a.width;
  const y1 = a.y + LINE_Y;
  const x2 = b.x;
  const y2 = b.y + LINE_Y;
  if (y1 === y2) return `M ${String(x1)} ${String(y1)} H ${String(x2)}`;
  const turn = x2 - GAP.x / 2;
  return `M ${String(x1)} ${String(y1)} H ${String(turn - 10)} Q ${String(turn)} ${String(y1)} ${String(turn)} ${String(y1 + Math.sign(y2 - y1) * 10)} V ${String(y2 - Math.sign(y2 - y1) * 10)} Q ${String(turn)} ${String(y2)} ${String(turn + 10)} ${String(y2)} H ${String(x2)}`;
}

// The prototype's width on the board: its lane and frame.
export function laneWidth(lane: Lane, screen: ScreenKind = "desktop"): number {
  return laneSize(lane, screen).width + FRAMED;
}
