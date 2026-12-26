// Where the board looks: it fits the things after each layout, until a
// person moves or zooms it; then only when a new thing comes. It moves to a
// thing the kobold points at while the page is open: what it pointed at
// before the page opened is old news, and the board opens fitted.

import { type OnMoveStart, useReactFlow } from "@xyflow/react";
import { useEffect, useRef } from "react";

import type { ThingNode } from "./nodes";
import { onPhone } from "./on-phone";

export function useBoardView(
  nodes: ThingNode[],
  arranged: number,
  pointed: { thing: string; times: number } | null,
): OnMoveStart {
  const { fitView } = useReactFlow<ThingNode>();
  const view = useRef({ count: 0, touched: false });
  // The things' sizes: a card can change its size after it was laid out (a
  // prototype or a diagram settling to fit its card), and a fit made before
  // that opened the board far too small in its corner.
  const sizes = nodes
    .map((n) => `${String(n.measured?.width)}x${String(n.measured?.height)}`)
    .join("|");
  const newest = nodes.at(-1)?.id;
  useEffect(() => {
    if (arranged === 0) return;
    const more = nodes.length > view.current.count;
    view.current.count = nodes.length;
    if (view.current.touched && !more) return;
    // On the next frame, once the things moved to their places.
    const frame = requestAnimationFrame(() => {
      // Never too small to read: a phone opens on the newest card.
      void fitView({
        duration: 400,
        maxZoom: 1,
        ...(onPhone() && newest
          ? { nodes: [{ id: newest }], padding: 0.06 }
          : { padding: 0.12 }),
      });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [arranged, nodes.length, newest, sizes, fitView]);

  const thing = pointed?.thing ?? null;
  const times = pointed?.times ?? 0;
  const there = thing !== null && nodes.some((n) => n.id === thing);
  const seen = useRef(times);
  useEffect(() => {
    if (times === seen.current) return;
    if (thing && there)
      void fitView({
        nodes: [{ id: thing }],
        duration: 600,
        maxZoom: 1,
        padding: 0.4,
      });
  }, [thing, times, there, fitView]);

  // Moved by a person (an event), not by fitting the view.
  return (event) => {
    if (event) view.current.touched = true;
  };
}
