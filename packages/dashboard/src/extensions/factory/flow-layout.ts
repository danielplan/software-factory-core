// Where the Flow tab draws the build line: To do, the steps in order left to
// right (a little more room where a phase ends) and the end of the row; each
// fixer under the step it fixes; the phases' names above their steps. A card
// ends in Review or Done: the row ends where its last step ends the card,
// and Review sits under the step that ends it there. The arrows: along the
// line, down from a step to its fixer and back, down to Review, and over the
// top from a step back to the one a failure returns to. A step that ends the
// card early, in Done, says so under itself. Every arrow is data of the
// line (flow-steps.ts). Kept apart from the chart so it is checked on its
// own.

import type {
  FlowPhase,
  FlowStep,
  FlowView,
  TeamLineView,
  StepRun,
} from "@/api/schemas/flow";

export const DOT = 52;
export const NODE_WIDTH = 120;
const STEP_X = 136;
const PHASE_GAP = 36;
const FIXER_Y = 140;
// Above the highest arrow over the top.
export const PHASE_Y = -100;

export const FROM_TODO = "from-todo";
export const TO_REVIEW = "to-review";
export const TO_DONE = "to-done";

export type Side = "t" | "b" | "l" | "r";

export type FlowSpot = {
  id: string;
  // The step drawn there; none for To do, Review and Done.
  step: FlowStep | null;
  x: number;
  y: number;
  // The ways the step ends the card in Done, when no arrow draws them.
  early: string[];
};

// What an arrow says: what happened (a step's `when`), and how often.
export type FlowLabel = {
  when: string;
  rounds: number | null;
  // Where the card ends once the rounds are used up.
  then: "review" | "done" | null;
};

export type FlowLink = {
  from: string;
  to: string;
  out: Side;
  into: Side;
  // What it is, on an arrow a failure or an ending takes.
  label: FlowLabel | null;
  fail: boolean;
  // How far an arrow over the top goes up.
  offset: number | null;
};

export type PhaseSpan = { phase: FlowPhase; from: number; to: number };

export type FlowLayout = {
  spots: FlowSpot[];
  links: FlowLink[];
  phases: PhaseSpan[];
};

const along = (from: string, to: string): FlowLink => ({
  from,
  to,
  out: "r",
  into: "l",
  label: null,
  fail: false,
  offset: null,
});

const label = (when: string, rounds: number | null = null): FlowLabel => ({
  when,
  rounds,
  then: null,
});

// Where the row ends: where the line's last step ends a card that passes it.
const endOfRow = (line: FlowStep[]) =>
  line.at(-1)?.ends.some((end) => end.to === "done") ? TO_DONE : TO_REVIEW;

// To do, the steps and the row's end, and the phases they make.
function row(line: FlowStep[]) {
  const spots: FlowSpot[] = [
    { id: FROM_TODO, step: null, x: 0, y: 0, early: [] },
  ];
  const phases: PhaseSpan[] = [];
  let x = STEP_X;
  for (const step of line) {
    const last = phases.at(-1);
    if (last?.phase === step.phase) last.to = x + NODE_WIDTH;
    else {
      if (last) x += PHASE_GAP;
      phases.push({ phase: step.phase, from: x, to: x + NODE_WIDTH });
    }
    const early =
      step === line.at(-1)
        ? []
        : step.ends.filter((end) => end.to === "done").map((end) => end.when);
    spots.push({ id: step.id, step, x, y: 0, early });
    x += STEP_X;
  }
  const end = endOfRow(line);
  spots.push({ id: end, step: null, x: x + PHASE_GAP / 2, y: 0, early: [] });
  return { spots, phases };
}

// Each fixer under its step: down when the step fails, back when fixed.
function fixersOf(view: FlowView, spots: FlowSpot[]) {
  return view.fixers.flatMap((fixer) => {
    const fixed = spots.find((spot) => spot.id === fixer.fixes?.step);
    if (!fixed || !fixer.fixes) return [];
    return [
      {
        spot: { id: fixer.id, step: fixer, x: fixed.x, y: FIXER_Y, early: [] },
        links: [
          {
            ...along(fixed.id, fixer.id),
            out: "b" as const,
            into: "t" as const,
            label: label(
              fixer.fixes.when,
              fixer.fixes.rounds > 1 ? fixer.fixes.rounds : null,
            ),
            fail: true,
          },
          {
            ...along(fixer.id, fixed.id),
            out: "l" as const,
            into: "l" as const,
          },
        ],
      },
    ];
  });
}

// A failure that goes back to an earlier step: over the top, each a little
// higher than the one before.
function backLinks(line: FlowStep[]): FlowLink[] {
  const ids = new Set(line.map((step) => step.id));
  return line
    .filter((step) => step.fail?.back && ids.has(step.fail.back))
    .map((step, index) => ({
      ...along(step.id, step.fail?.back ?? ""),
      out: "t",
      into: "t",
      label: {
        when: step.fail?.when ?? "",
        rounds: step.fail?.rounds ?? 1,
        then: step.fail?.then ?? null,
      },
      fail: true,
      offset: 34 + index * 18,
    }));
}

// Review under the first step that ends a card there, when the row does not
// end in it, and an arrow down from each step that does.
function reviewOf(line: FlowStep[], spots: FlowSpot[], auto: boolean) {
  if (endOfRow(line) === TO_REVIEW) return { spots: [], links: [] };
  const ending = line.filter((step) =>
    step.ends.some((end) => end.to === "review"),
  );
  const under = spots.find((spot) => spot.id === ending[0]?.id);
  if (!under) return { spots: [], links: [] };
  const spot = {
    id: TO_REVIEW,
    step: null,
    x: under.x,
    y: FIXER_Y,
    early: [],
  };
  const links = ending.map((step, index): FlowLink => {
    const when = step.ends.find((end) => end.to === "review")?.when ?? "";
    const off = !auto && asksToMerge(step);
    return {
      ...along(step.id, TO_REVIEW),
      out: "b",
      into: index === 0 ? "t" : "r",
      label: label(off ? "every other card" : when),
    };
  });
  return { spots: [spot], links };
}

// The step that asks whether to merge: the "Merge by itself" switch is its.
export const asksToMerge = (step: FlowStep) => step.id === "proven";

// What the arrow along the line says: a decision's yes (with Merge by itself
// off, only the owner's Merge), and how the last step ends a card.
function alongLabel(step: FlowStep | null, auto: boolean, last: boolean) {
  if (!step) return null;
  if (asksToMerge(step)) return label(auto ? "yes" : "only your Merge");
  const done = step.ends.find((end) => end.to === "done");
  return last && done ? label(done.when) : null;
}

// `auto`: whether Merge by itself is on.
export function flowLayout(view: FlowView, auto = true): FlowLayout {
  const { spots, phases } = row(view.line);
  const fixers = fixersOf(view, spots);
  const review = reviewOf(view.line, spots, auto);
  const rowLinks = spots.slice(1).map((to, index) => {
    const from = spots[index];
    const last = to.step === null;
    return {
      ...along(from?.id ?? "", to.id),
      label: alongLabel(from?.step ?? null, auto, last),
    };
  });
  return {
    spots: [...spots, ...review.spots, ...fixers.map((one) => one.spot)],
    links: [
      ...rowLinks,
      ...review.links,
      ...fixers.flatMap((one) => one.links),
      ...backLinks(view.line),
    ],
    phases,
  };
}

// Whether the builder can stop on this step and ask the owner: at once, or
// once the rounds back are used up. A failure that ends the card in a column
// then (Merge: Review) asks nothing.
export const asksOwner = (step: FlowStep) =>
  (step.fail !== null && step.fail.then === null) || step.asksWhen !== null;

// What a step's failure does, in the order the panel says it.
export function outcomesOf(
  step: FlowStep,
  view: FlowView,
): {
  when: string;
  to: string | null;
  rounds: number | null;
  // Where the card ends once the rounds are used up, instead of asking.
  then?: "review" | "done";
}[] {
  const all = [...view.line, ...view.fixers];
  const nameOf = (id: string) => all.find((one) => one.id === id)?.name ?? id;
  const fixers = view.fixers
    .filter((fixer) => fixer.fixes?.step === step.id)
    .map((fixer) => ({
      when: fixer.fixes?.when ?? "",
      to: fixer.name,
      rounds: fixer.fixes?.rounds ?? null,
    }));
  const fail = step.fail
    ? [
        {
          when: step.fail.when,
          to: step.fail.back ? nameOf(step.fail.back) : null,
          rounds: step.fail.rounds,
          ...(step.fail.then ? { then: step.fail.then } : {}),
        },
      ]
    : [];
  const asks = step.asksWhen
    ? [{ when: step.asksWhen, to: null, rounds: null }]
    : [];
  return [...fixers, ...fail, ...asks];
}

// The default line without the steps a team's line leaves out, and without
// their fixers: the line a card with its label walks (core lines.ts).
export function narrowed(view: FlowView, line: TeamLineView | null): FlowView {
  if (!line) return view;
  const out = new Set(line.leaveOut);
  return {
    ...view,
    line: view.line.filter((step) => !out.has(step.id)),
    fixers: view.fixers.filter(
      (fixer) => fixer.fixes === null || !out.has(fixer.fixes.step),
    ),
  };
}

// How a step went in a card's run: how it ended the last time it ran, and
// how many times it failed or stopped before.
export type StepMark = {
  outcome: StepRun["outcome"];
  fails: number;
  note: string | null;
};

export function marksOf(steps: StepRun[]): Record<string, StepMark> {
  const marks: Record<string, StepMark> = {};
  for (const one of steps) {
    const was = marks[one.step];
    const failed = one.outcome === "failed" || one.outcome === "stopped";
    marks[one.step] = {
      outcome: one.outcome,
      fails: (was?.fails ?? 0) + (failed ? 1 : 0),
      note: failed ? one.note : (was?.note ?? null),
    };
  }
  return marks;
}
