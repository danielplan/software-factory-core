// How the builder works on a card, drawn as a flow chart (React Flow): each
// step it takes as a box, each decision as a rhombus with its answers on the
// arrows, the stops that need a person and the ends as pills. Where it is
// now stands out (with which session or round), the steps it went through
// are ticked. Pointing at or choosing a box says, below the chart, what the
// builder does there; by default the step it is at now.

import "@xyflow/react/dist/style.css";

import {
  type Edge,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import type { TFunction } from "i18next";
import { Route } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { FlowAt } from "@/api/schemas/work";
import { cn } from "@/lib/utils";

import {
  type Flow,
  flowOf,
  nowIn,
  type NodeId,
  type Shape,
  type Where,
  whereOf,
} from "./build-flow-graph";
import { type BoxNode, NODE_TYPES, type State } from "./build-flow-box";
import { Heading, STEP } from "./card-history";

// The grid: the distance between columns and between rows, each shape's
// size, and the chart's width (three columns).
const COLUMN = 175;
const ROW = 72;
const SIZE: Record<Shape, { width: number; height: number }> = {
  step: { width: 172, height: 42 },
  decision: { width: 150, height: 62 },
  stop: { width: 112, height: 32 },
  end: { width: 140, height: 30 },
};
// A step beside the main line is narrower, so the answers on the arrows
// to it stay readable.
const SIDE_STEP = 132;
const WIDTH = COLUMN * 2 + SIZE.step.width;

function sizeOf(shape: Shape, col: number) {
  return shape === "step" && col !== 0
    ? { ...SIZE.step, width: SIDE_STEP }
    : SIZE[shape];
}

const COLOURS = {
  "--xy-background-color": "transparent",
  "--xy-edge-stroke-default": "var(--arrow)",
  "--xy-edge-stroke-width-default": "1.25",
  "--xy-edge-label-background-color-default": "var(--card)",
  "--xy-edge-label-color-default": "var(--muted-foreground)",
} as React.CSSProperties;

export function BuildFlow(
  props: Readonly<{ flow: FlowAt[]; inReview: boolean }>,
) {
  return (
    <ReactFlowProvider>
      <Chart {...props} />
    </ReactFlowProvider>
  );
}

// Which session or round the step it is at now is, in words.
function detailOf(where: Where, m: TFunction): string | null {
  if (where.round === null || where.of === null) return null;
  const key = where.now === "build" ? "session" : "round";
  return m(`factory.flow.${key}`, { n: where.round, of: where.of });
}

function stateOf(now: boolean, passed: boolean): State {
  if (now) return "now";
  return passed ? "passed" : "ahead";
}

// The boxes, placed on the grid, each with its state.
function boxesOf(
  chart: Flow,
  where: Where,
  shown: NodeId | null,
  m: TFunction,
): BoxNode[] {
  const detail = detailOf(where, m);
  return chart.nodes.map((node) => {
    const size = sizeOf(node.shape, node.col);
    const now = node.step !== undefined && node.step === where.now;
    const passed = node.step !== undefined && where.passed.has(node.step);
    return {
      id: node.id,
      type: "box",
      position: {
        x: WIDTH / 2 + node.col * COLUMN - size.width / 2,
        y: node.row * ROW + (ROW - size.height) / 2,
      },
      data: {
        shape: node.shape,
        size,
        label: m(`factory.flow.nodes.${node.id}.label`),
        detail: now ? detail : null,
        state: stateOf(now, passed),
        chosen: node.id === shown,
      },
      draggable: false,
      selectable: false,
      connectable: false,
    };
  });
}

function linesOf(chart: Flow, m: TFunction): Edge[] {
  return chart.edges.map((edge) => ({
    id: `${edge.from}-${edge.to}`,
    source: edge.from,
    target: edge.to,
    sourceHandle: `${edge.out}-out`,
    targetHandle: `${edge.in}-in`,
    type: "smoothstep",
    label: edge.label ? m(`factory.flow.edges.${edge.label}`) : undefined,
    labelStyle: { fontSize: 10 },
    labelBgPadding: [3, 1],
    markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
  }));
}

function Chart({
  flow,
  inReview,
}: Readonly<{ flow: FlowAt[]; inReview: boolean }>) {
  const t = useTranslation().t;
  const where = whereOf(flow, inReview);
  const chart = flowOf(where.variant);
  const nowId = nowIn(chart, where.now);
  const [chosen, choose] = useState<NodeId | null>(null);
  const shown = chosen ?? nowId ?? chart.nodes[0]?.id ?? null;
  const rows = Math.max(...chart.nodes.map((node) => node.row)) + 1;
  const pick = (_event: unknown, node: BoxNode) => {
    choose(node.id as NodeId);
  };
  return (
    <section className="grid gap-2.5">
      <Heading icon={Route}>{t("factory.flow.title")}</Heading>
      <p className="text-xs text-muted-foreground">
        {nowId
          ? t("factory.flow.nowAt", {
              step: t(`factory.flow.nodes.${nowId}.label`),
            })
          : t("factory.flow.notNow")}
      </p>
      <div
        style={{ aspectRatio: `${String(WIDTH + 24)} / ${String(rows * ROW)}` }}
        className="w-full overflow-hidden rounded-xl border border-border-soft"
      >
        <ReactFlow<BoxNode>
          nodes={boxesOf(chart, where, shown, t)}
          edges={linesOf(chart, t)}
          nodeTypes={NODE_TYPES}
          onNodeClick={pick}
          onNodeMouseEnter={pick}
          fitView
          fitViewOptions={{ padding: 0.03 }}
          nodesConnectable={false}
          nodesDraggable={false}
          elementsSelectable={false}
          edgesFocusable={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          panOnDrag={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
          aria-label={t("factory.flow.title")}
          style={COLOURS}
        />
      </div>
      {shown && <Explained id={shown} />}
      <p className="text-xs text-faint">{t("factory.flow.paused")}</p>
    </section>
  );
}

// What the builder does at the box pointed at, below the chart.
function Explained({ id }: Readonly<{ id: NodeId }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-1 rounded-xl bg-ground px-3.5 py-2.5">
      <p className={cn(STEP, "font-semibold")}>
        {t(`factory.flow.nodes.${id}.label`)}
      </p>
      <p className="text-[13px] text-muted-foreground">
        {t(`factory.flow.nodes.${id}.about`)}
      </p>
    </div>
  );
}
