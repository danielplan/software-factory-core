// A step on the Flow chart: its icon in a solid circle for an agent step
// (Claude Code following a skill), in a grey square for a runner step (the
// factory's own code), with its name and its skill under it. A hand on it
// says the builder can stop there and ask; an extension's step says which
// extension adds it. To do and Review are plain grey circles.

import { Handle, type Node, type NodeProps, Position } from "@xyflow/react";
import {
  BookMarked,
  Check,
  Code,
  Eye,
  GitCompareArrows,
  GitMerge,
  GitPullRequest,
  Hand,
  Inbox,
  ListChecks,
  type LucideIcon,
  Sparkles,
  Split,
  SquareKanban,
  UserRound,
  Wrench,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FlowIcon, FlowStep } from "@/api/schemas/flow";
import { cn } from "@/lib/utils";

import {
  asksOwner,
  DOT,
  NODE_WIDTH,
  type Side,
  type StepMark,
} from "./flow-layout";

const ICONS: Record<FlowIcon, LucideIcon> = {
  inbox: Inbox,
  merge: GitMerge,
  conflict: GitCompareArrows,
  code: Code,
  sparkles: Sparkles,
  checks: ListChecks,
  wrench: Wrench,
  eye: Eye,
  person: UserRound,
  book: BookMarked,
  "pull-request": GitPullRequest,
  decision: Split,
};

export type DotData = {
  step: FlowStep | null;
  // The step's name, or the column of a spot without a step.
  name: string;
  // The ways it ends the card early, in words.
  early: string[];
  // The extension that adds the step, when it is not Factory.
  from: string | null;
  chosen: boolean;
  // How it went in the card's run shown, if it ran there.
  mark: StepMark | null;
  // In how many of the last runs it failed or stopped.
  failures: number | null;
};
export type DotNode = Node<DotData, "dot">;

const SIDES: Record<Side, Position> = {
  t: Position.Top,
  b: Position.Bottom,
  l: Position.Left,
  r: Position.Right,
};
const INSET = (NODE_WIDTH - DOT) / 2;
// Each side takes arrows in and sends them out.
const ENDS = [
  { type: "target", end: "in" },
  { type: "source", end: "out" },
] as const;
const HANDLE = "!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent";

// The arrows meet the circle at its sides and top; one below leaves from
// under the step's words.
function placeOf(side: Side) {
  if (side === "l") return { top: DOT / 2, left: INSET };
  if (side === "r") return { top: DOT / 2, right: INSET, left: "auto" };
  return undefined;
}

function Handles() {
  return (Object.keys(SIDES) as Side[]).map((side) => (
    <span key={side}>
      {ENDS.map(({ type, end }) => (
        <Handle
          key={type}
          id={`${side}-${end}`}
          type={type}
          position={SIDES[side]}
          isConnectable={false}
          className={HANDLE}
          style={placeOf(side)}
        />
      ))}
    </span>
  ));
}

// A decision is a diamond: a square turned, its icon upright.
function Diamond() {
  return (
    <span
      aria-hidden
      style={{ width: DOT * 0.72, height: DOT * 0.72 }}
      className="absolute rotate-45 rounded-md border border-border bg-ground"
    />
  );
}

// The shape of a step by who does it; the decision is a diamond.
function shapeOf(step: FlowStep | null): string {
  if (!step)
    return "rounded-full border-transparent bg-ground text-muted-foreground";
  if (step.who === "agent")
    return "rounded-full border-wash-foreground bg-wash-foreground text-white";
  if (step.icon === "decision") return "border-transparent text-foreground";
  return "rounded-lg border-border bg-ground text-foreground";
}

function Shape({ step }: Readonly<{ step: FlowStep | null }>) {
  const Icon = step ? ICONS[step.icon] : SquareKanban;
  const decision = step?.icon === "decision";
  return (
    <span
      style={{ width: DOT, height: DOT }}
      className={cn("relative grid place-items-center border", shapeOf(step))}
    >
      {decision && <Diamond />}
      <Icon aria-hidden className="relative size-5" strokeWidth={1.75} />
      {step && asksOwner(step) && (
        <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-card text-warning shadow-card">
          <Hand aria-hidden className="size-3" />
        </span>
      )}
    </span>
  );
}

// The ring around a step by how it went in the run shown.
const RINGS: Record<StepMark["outcome"] | "none", string> = {
  none: "",
  passed: "",
  now: "ring-4 ring-wash-foreground/40 ring-offset-2 animate-pulse",
  failed: "ring-2 ring-destructive/60 ring-offset-2",
  stopped: "ring-2 ring-destructive/60 ring-offset-2",
};

// A tick on a step that passed; the count of the last runs it failed in.
function Marked({
  mark,
  failures,
}: Readonly<{ mark: StepMark | null; failures: number | null }>) {
  const t = useTranslation().t;
  return (
    <>
      {mark?.outcome === "passed" && (
        <span className="absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full bg-success text-white">
          <Check aria-hidden className="size-2.5" strokeWidth={3} />
        </span>
      )}
      {failures ? (
        <span className="absolute -bottom-1.5 -left-3 rounded-full bg-destructive px-1.5 text-[10px] font-semibold text-white">
          {t("factory.flow.ofRuns", { n: failures })}
        </span>
      ) : null}
    </>
  );
}

export function Dot({ data }: NodeProps<DotNode>) {
  const t = useTranslation().t;
  const { step } = data;
  return (
    <div
      style={{ width: NODE_WIDTH }}
      className={cn(
        "grid justify-items-center gap-1.5 text-center",
        step && "cursor-pointer",
      )}
    >
      <span
        className={cn(
          "relative rounded-xl",
          data.chosen && "ring-2 ring-foreground/25 ring-offset-2",
          RINGS[data.mark?.outcome ?? "none"],
        )}
      >
        <Shape step={step} />
        <Marked mark={data.mark} failures={data.failures} />
      </span>
      <span className="text-xs leading-tight font-medium">{data.name}</span>
      {step?.skill && (
        <span className="-mt-1 font-mono text-[10px] text-wash-foreground">
          {step.skill}
        </span>
      )}
      {data.mark && data.mark.fails > 0 && (
        <span className="-mt-1 text-[10px] text-destructive">
          {t("factory.flow.failed", { count: data.mark.fails })}
        </span>
      )}
      {data.early.map((words) => (
        <span key={words} className="-mt-0.5 text-[10px] text-success">
          {words}
        </span>
      ))}
      {data.from && (
        <span className="-mt-0.5 rounded bg-ground px-1.5 text-[10px] font-medium text-muted-foreground">
          {t("factory.flow.from", { extension: data.from })}
        </span>
      )}
      <Handles />
    </div>
  );
}
