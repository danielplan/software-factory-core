// Where the board looks: it fits the things after each layout (readable
// and clear of the toolbar, lib/board-view.ts), until a person moves or
// zooms it; then only when a new thing comes. It moves to a
// thing the kobold points at while the page is open: what it pointed at
// before the page opened is old news, and the board opens fitted.

import { type OnMoveStart, useReactFlow, useStore } from "@xyflow/react";
import { useEffect, useRef } from "react";

import { fittedView } from "@/lib/board-view";

import type { ThingNode } from "./nodes";

export function useBoardView(
  nodes: ThingNode[],
  arranged: number,
  pointed: { thing: string; times: number } | null,
): OnMoveStart {
  const { fitView, getNodes, getNodesBounds, setViewport } =
    useReactFlow<ThingNode>();
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const view = useRef({ count: 0, touched: false });
  useEffect(() => {
    if (arranged === 0 || nodes.length === 0) return;
    const more = nodes.length > view.current.count;
    view.current.count = nodes.length;
    if (view.current.touched && !more) return;
    void setViewport(fittedView(getNodesBounds(getNodes()), width, height), {
      duration: 400,
    });
  }, [
    arranged,
    nodes.length,
    width,
    height,
    getNodes,
    getNodesBounds,
    setViewport,
  ]);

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
