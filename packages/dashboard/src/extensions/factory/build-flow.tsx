// How the builder works on a card, drawn as a flow chart (React Flow): each
// step it takes as a box, each decision as a rhombus with its answers on the
// arrows, the stops that need a person and the ends as pills. Where it is
// now stands out (with which session or round), the steps it went through
// are ticked. Pointing at or choosing a box says, below the chart, what the
// builder does there; by default the step it is at now.

import "@xyflow/react/dist/style.css";

import {
  type Edge,
  Handle,
  MarkerType,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import type { TFunction } from "i18next";
import { Check, Route } from "lucide-react";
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
  type Side,
  type Where,
  whereOf,
} from "./build-flow-graph";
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
const WIDTH = COLUMN * 2 + SIZE.step.width;

type State = "now" | "passed" | "ahead";
type BoxData = {
  shape: Shape;
  label: string;
  // Which session or round, at the step it is at now.
  detail: string | null;
  state: State;
  chosen: boolean;
};
type BoxNode = Node<BoxData, "box">;

const POSITION: Record<Side, Position> = {
  t: Position.Top,
  b: Position.Bottom,
  l: Position.Left,
  r: Position.Right,
};
const HANDLE = "!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent";

// Every side takes lines in and lets them out.
function Handles() {
  return (Object.keys(POSITION) as Side[]).map((side) => (
    <span key={side}>
      <Handle
        id={`${side}-in`}
        type="target"
        position={POSITION[side]}
        isConnectable={false}
        className={HANDLE}
      />
      <Handle
        id={`${side}-out`}
        type="source"
        position={POSITION[side]}
        isConnectable={false}
        className={HANDLE}
      />
    </span>
  ));
}

function Box({ data }: NodeProps<BoxNode>) {
  return data.shape === "decision" ? (
    <Rhombus data={data} />
  ) : (
    <Plain data={data} />
  );
}

// A decision: a rhombus with its question inside.
function Rhombus({ data }: Readonly<{ data: BoxData }>) {
  const { width, height } = SIZE.decision;
  const points = [
    [width / 2, 1],
    [width - 1, height / 2],
    [width / 2, height - 1],
    [1, height / 2],
  ]
    .map((point) => point.join(","))
    .join(" ");
  return (
    <div
      style={{ width, height }}
      className="relative grid cursor-pointer place-items-center"
    >
      <svg
        aria-hidden
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        className="absolute inset-0 overflow-visible"
      >
        <polygon
          points={points}
          className={cn(
            "fill-card stroke-arrow",
            data.chosen && "stroke-wash-foreground",
          )}
          strokeWidth={data.chosen ? 2 : 1.25}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center px-8 text-center text-[11px] leading-tight font-medium">
        {data.label}
      </span>
      <Handles />
    </div>
  );
}

const PLAIN: Record<Exclude<Shape, "decision">, string> = {
  step: "rounded-lg border border-border-soft bg-card",
  stop: "rounded-full border border-dashed border-warning/60 bg-warning/[0.07] text-[11px]",
  end: "rounded-full bg-ground text-[11px] font-medium text-muted-foreground",
};
const STATE: Record<State, string> = {
  now: "border-wash-foreground/50 bg-wash font-semibold text-wash-foreground shadow-[0_0_0_4px_var(--wash)]",
  passed: "text-muted-foreground",
  ahead: "",
};

// A step, a stop or an end: a box or a pill.
function Plain({ data }: Readonly<{ data: BoxData }>) {
  const shape = data.shape === "decision" ? "step" : data.shape;
  return (
    <div
      style={SIZE[shape]}
      className={cn(
        "flex cursor-pointer items-center justify-center gap-1.5 px-2.5 text-center text-[11.5px] leading-tight",
        PLAIN[shape],
        STATE[data.state],
        data.chosen && "ring-2 ring-wash-foreground/40",
      )}
    >
      {data.state === "now" && (
        <span
          aria-hidden
          className="size-1.5 flex-none animate-breathe rounded-full bg-wash-foreground"
        />
      )}
      {data.state === "passed" && (
        <Check aria-hidden className="size-3 flex-none text-success" />
      )}
      <span className="grid">
        <span>{data.label}</span>
        {data.detail && (
          <span className="text-[10px] font-normal">{data.detail}</span>
        )}
      </span>
      <Handles />
    </div>
  );
}

const NODE_TYPES = { box: Box };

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
    const size = SIZE[node.shape];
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
