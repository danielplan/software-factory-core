// The builder's flow on a card as a chart: the steps it takes (boxes), the
// decisions between them (rhombi) and where it ends (pills), in the order of
// the server's builder/jobs.ts (and sessions.ts, newest-main.ts, checks.ts).
// Two flows: building a card from To do, and answering review comments on
// its pull request; both bring in the newest main, run the checks and push.
// Laid out by hand on a grid: the main line down the middle, the stops and
// settling a clash at the left, the loops (docs, fixing) at the right. Kept
// apart from the component so it is checked on its own.

import type { FlowAt } from "../../api/schemas/work.ts";

export type FlowStep = FlowAt["step"];

// Every box in either flow (each has its words in factory.flow.nodes).
export type NodeId =
  | "fromTodo"
  | "byHand"
  | "leftToThem"
  | "start"
  | "build"
  | "finished"
  | "asksYou"
  | "docsOwed"
  | "docs"
  | "main"
  | "clash"
  | "settle"
  | "settled"
  | "checks"
  | "green"
  | "checksStop"
  | "fix"
  | "push"
  | "pr"
  | "review"
  | "fromReview"
  | "byHandPr"
  | "leftToThemPr"
  | "comments"
  | "answered"
  | "asksOnPr"
  | "checksStopPr"
  | "replies";

// The answers on the arrows after a decision (factory.flow.edges).
type Answer =
  | "yes"
  | "no"
  | "notYet"
  | "stops"
  | "done"
  | "red"
  | "redAfter"
  | "green"
  | "refused";

// A step the builder takes, a decision, a stop that needs a person, or where
// the flow starts or ends.
export type Shape = "step" | "decision" | "stop" | "end";

export type FlowNode = {
  id: NodeId;
  shape: Shape;
  // The column (left, middle, right) and the row it sits in.
  col: -1 | 0 | 1;
  row: number;
  // The server's step it stands for, when it is one.
  step?: FlowStep;
};

export type Side = "t" | "b" | "l" | "r";

export type FlowEdge = {
  from: NodeId;
  to: NodeId;
  out: Side;
  in: Side;
  // The answer it stands for, after a decision.
  label?: Answer;
};

export type Flow = { nodes: FlowNode[]; edges: FlowEdge[] };

export type Variant = "build" | "review";

// The newest main, a clash settled, the checks with up to three rounds of
// fixing, the push (checks.ts, newest-main.ts): the same in both flows,
// from a row on. A clash it cannot settle, or checks still red, stops it at
// the one stop at the left (the card's own for a build, the pull request's
// for an answer to review comments).
function middle(row: number, stop: "checksStop" | "checksStopPr"): Flow {
  return {
    nodes: [
      { id: "main", shape: "step", col: 0, row, step: "main" },
      { id: "clash", shape: "decision", col: 0, row: row + 1 },
      { id: "settle", shape: "step", col: -1, row: row + 1, step: "settle" },
      { id: "settled", shape: "decision", col: -1, row: row + 2 },
      { id: "checks", shape: "step", col: 0, row: row + 2, step: "checks" },
      { id: "green", shape: "decision", col: 0, row: row + 3 },
      { id: "fix", shape: "step", col: 1, row: row + 3, step: "fix" },
      { id: stop, shape: "stop", col: -1, row: row + 3 },
      { id: "push", shape: "step", col: 0, row: row + 4, step: "push" },
    ],
    edges: [
      { from: "main", to: "clash", out: "b", in: "t" },
      { from: "clash", to: "settle", out: "l", in: "r", label: "yes" },
      { from: "clash", to: "checks", out: "b", in: "t", label: "no" },
      { from: "settle", to: "settled", out: "b", in: "t" },
      { from: "settled", to: "checks", out: "r", in: "l", label: "yes" },
      { from: "settled", to: stop, out: "b", in: "t", label: "no" },
      { from: "checks", to: "green", out: "b", in: "t" },
      { from: "green", to: "fix", out: "r", in: "l", label: "red" },
      { from: "fix", to: "checks", out: "t", in: "r" },
      { from: "green", to: stop, out: "l", in: "r", label: "redAfter" },
      { from: "green", to: "push", out: "b", in: "t", label: "green" },
      { from: "push", to: "fix", out: "r", in: "b", label: "refused" },
    ],
  };
}

const BUILD: Flow = (() => {
  const rest = middle(6, "checksStop");
  return {
    nodes: [
      { id: "fromTodo", shape: "end", col: 0, row: 0 },
      { id: "byHand", shape: "decision", col: 0, row: 1 },
      { id: "leftToThem", shape: "stop", col: -1, row: 1 },
      { id: "start", shape: "step", col: 0, row: 2, step: "start" },
      { id: "build", shape: "step", col: 0, row: 3, step: "build" },
      { id: "finished", shape: "decision", col: 0, row: 4 },
      { id: "asksYou", shape: "stop", col: -1, row: 4 },
      { id: "docsOwed", shape: "decision", col: 0, row: 5 },
      { id: "docs", shape: "step", col: 1, row: 5, step: "docs" },
      ...rest.nodes,
      { id: "pr", shape: "step", col: 0, row: 11, step: "pr" },
      { id: "review", shape: "end", col: 0, row: 12 },
    ],
    edges: [
      { from: "fromTodo", to: "byHand", out: "b", in: "t" },
      { from: "byHand", to: "leftToThem", out: "l", in: "r", label: "yes" },
      { from: "byHand", to: "start", out: "b", in: "t", label: "no" },
      { from: "start", to: "build", out: "b", in: "t" },
      { from: "build", to: "finished", out: "b", in: "t" },
      { from: "finished", to: "build", out: "r", in: "r", label: "notYet" },
      { from: "finished", to: "asksYou", out: "l", in: "r", label: "stops" },
      { from: "finished", to: "docsOwed", out: "b", in: "t", label: "done" },
      { from: "docsOwed", to: "docs", out: "r", in: "l", label: "yes" },
      { from: "docs", to: "main", out: "b", in: "r" },
      { from: "docsOwed", to: "main", out: "b", in: "t", label: "no" },
      ...rest.edges,
      { from: "push", to: "pr", out: "b", in: "t" },
      { from: "pr", to: "review", out: "b", in: "t" },
    ],
  };
})();

const REVIEW: Flow = (() => {
  const rest = middle(4, "checksStopPr");
  return {
    nodes: [
      { id: "fromReview", shape: "end", col: 0, row: 0 },
      { id: "byHandPr", shape: "decision", col: 0, row: 1 },
      { id: "leftToThemPr", shape: "stop", col: -1, row: 1 },
      { id: "comments", shape: "step", col: 0, row: 2, step: "comments" },
      { id: "answered", shape: "decision", col: 0, row: 3 },
      { id: "asksOnPr", shape: "stop", col: -1, row: 3 },
      ...rest.nodes,
      { id: "replies", shape: "end", col: 0, row: 9 },
    ],
    edges: [
      { from: "fromReview", to: "byHandPr", out: "b", in: "t" },
      {
        from: "byHandPr",
        to: "leftToThemPr",
        out: "l",
        in: "r",
        label: "yes",
      },
      { from: "byHandPr", to: "comments", out: "b", in: "t", label: "no" },
      { from: "comments", to: "answered", out: "b", in: "t" },
      { from: "answered", to: "asksOnPr", out: "l", in: "r", label: "no" },
      { from: "answered", to: "main", out: "b", in: "t", label: "yes" },
      ...rest.edges,
      { from: "push", to: "replies", out: "b", in: "t" },
    ],
  };
})();

export function flowOf(variant: Variant): Flow {
  return variant === "build" ? BUILD : REVIEW;
}

// The box of the step it is at now; none when it isn't on the card.
export function nowIn(flow: Flow, now: FlowStep | null): NodeId | null {
  if (now === null) return null;
  return flow.nodes.find((node) => node.step === now)?.id ?? null;
}

// Where the builder is on this job: the step it is at now (with which time,
// for a step it repeats), the steps it went through before, and which flow
// it is (answering review comments, or building).
export type Where = {
  variant: Variant;
  now: FlowStep | null;
  round: number | null;
  of: number | null;
  passed: Set<FlowStep>;
};

export function whereOf(flow: FlowAt[], inReview = false): Where {
  const last = flow.at(-1) ?? null;
  const reviewing =
    flow.length > 0 ? flow.some((at) => at.step === "comments") : inReview;
  return {
    variant: reviewing ? "review" : "build",
    now: last?.step ?? null,
    round: last?.round ?? null,
    of: last?.of ?? null,
    passed: new Set(
      flow
        .slice(0, -1)
        .flatMap((at) => (at.step === last?.step ? [] : [at.step])),
    ),
  };
}
