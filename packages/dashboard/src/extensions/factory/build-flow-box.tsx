// The boxes of the builder's flow chart (build-flow.tsx): a step as a box,
// a decision as a rhombus, a stop or an end as a pill, each with a handle on
// every side so the arrows meet it where the layout needs.

import { Handle, type Node, type NodeProps, Position } from "@xyflow/react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import type { Shape, Side } from "./build-flow-graph";

export type State = "now" | "passed" | "ahead";
export type BoxData = {
  shape: Shape;
  size: { width: number; height: number };
  label: string;
  // Which session or round, at the step it is at now.
  detail: string | null;
  state: State;
  chosen: boolean;
};
export type BoxNode = Node<BoxData, "box">;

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
  const { width, height } = data.size;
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
      style={data.size}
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

export const NODE_TYPES = { box: Box };
