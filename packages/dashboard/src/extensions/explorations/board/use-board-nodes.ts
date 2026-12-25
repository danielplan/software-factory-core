// The board's things and arrows, kept in step with the page: things a
// person placed stay where they are; the others are laid out by topic, each
// group's things packed together in a named frame, the ways of one choice
// and the variants of a prototype in one column, and the groups and
// loose things left to right along the arrows (group-layout.ts), once each
// has been drawn and measured, and again whenever one comes, goes, changes
// size or group. Until then a thing is drawn invisibly. `arranged` counts
// the layouts, so the view can follow; `frames` are the groups' frames.

import { type Edge, useNodesState } from "@xyflow/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { ExplorationPage } from "@/api/client";

import { arrangeGroups, type Frame } from "@/lib/group-layout";
import { onPhone } from "./on-phone";
import {
  edgesOf,
  isOpenWay,
  nodesOf,
  ownedByPerson,
  shapeOf,
  type ThingNode,
} from "./nodes";

// What is laid out; in a group, its sticky notes come first, together.
function boxesOf(nodes: ThingNode[]) {
  const first = (n: ThingNode) =>
    n.data.thing.kind === "note" && n.data.thing.group ? 0 : 1;
  return nodes
    .filter((n) => !ownedByPerson(n))
    .toSorted((a, b) => first(a) - first(b))
    .map((n) => ({
      id: n.id,
      width: n.measured?.width ?? 0,
      height: n.measured?.height ?? 0,
      group: n.data.thing.group,
      ways: isOpenWay(n.data.thing),
      stacked: n.data.idea !== undefined,
      place: n.data.thing.place,
    }));
}

export function useBoardNodes(
  page: ExplorationPage,
  marks: { pointed: string | null; attached: string[]; unfolded: string[] },
) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ThingNode>([]);
  const edges = useMemo<Edge[]>(
    () => edgesOf(page, marks.unfolded),
    [page, marks.unfolded],
  );
  const latest = useRef({ nodes, edges });
  useLayoutEffect(() => {
    latest.current = { nodes, edges };
  });
  const [arranged, setArranged] = useState(0);
  const [frames, setFrames] = useState<Frame[]>([]);

  useEffect(() => {
    setNodes((earlier) => nodesOf(page, earlier, marks));
  }, [page, marks, setNodes]);

  const laid = nodes.filter((n) => !ownedByPerson(n));
  const measured =
    laid.length > 0 && laid.every((n) => n.measured?.height !== undefined);
  const shape = [
    ...laid.map(shapeOf),
    ...edges.map((e) => `${e.source}>${e.target}`),
  ].join("|");

  useEffect(() => {
    if (!measured) return;
    let stale = false;
    void arrangeGroups(
      boxesOf(latest.current.nodes),
      latest.current.edges,
      onPhone(),
    ).then((laidOut) => {
      if (stale) return;
      const { places } = laidOut;
      setFrames(laidOut.frames);
      setNodes((now) =>
        now.map((n) => ({
          ...n,
          position: n.data.thing.place ?? places.get(n.id) ?? n.position,
          data: { ...n.data, placed: true },
        })),
      );
      setArranged((count) => count + 1);
    });
    return () => {
      stale = true;
    };
  }, [shape, measured, setNodes]);

  return { nodes, edges, onNodesChange, arranged, frames };
}
