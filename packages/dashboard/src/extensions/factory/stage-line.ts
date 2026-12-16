// The stage line of a card in Building: the steps of the line the card runs on
// (the same data "See where it is on the line" draws, narrowed by a team's
// own line), each done, the one the card is on, or still to come. The step
// the card is on is the one its sign names while it builds, and the one its
// run stopped at when it asks, is paused, held or stuck. Kept apart from the
// component so it is checked on its own.

import type { BuildSign } from "../../api/schemas/build-sign.ts";
import type {
  FlowStep,
  FlowView,
  StepRun,
  TeamLineView,
} from "../../api/schemas/flow.ts";
import { narrowed } from "./flow-layout.ts";

export type Mark = "done" | "current" | "next";

export type StageStep = { id: string; name: string; mark: Mark };

// The step the card is on, as the line says it: a fixer shows under its own
// name (the step it fixes is the one lit). A step the line does not know has
// its name only.
export type StageNow = {
  id: string | null;
  name: string;
  about: string | null;
};

export type Stage = {
  steps: StageStep[];
  now: StageNow | null;
};

// The team's own line a card's panel names; none: the default line.
export function lineOf(
  view: FlowView,
  name: string | null,
): TeamLineView | null {
  return view.lines.find((one) => one.name === name) ?? null;
}

// The step the card is on: its sign's while it builds (the sign names the
// step), otherwise where its last run stopped (the step's id).
function wanted(
  all: FlowStep[],
  sign: BuildSign,
  run: StepRun[],
): { found: FlowStep | null; name: string | null } {
  if (sign.state === "building")
    return {
      found: all.find((one) => one.name === sign.step) ?? null,
      name: sign.step,
    };
  const id = run.at(-1)?.step;
  const found = all.find((one) => one.id === id) ?? null;
  return { found, name: found?.name ?? null };
}

// Where a step stands next to the lit one: none is lit when the step is
// unknown, so every step is still to come.
function markOf(index: number, lit: number): Mark {
  if (lit < 0 || index > lit) return "next";
  return index < lit ? "done" : "current";
}

function nowOf(found: FlowStep | null, name: string | null): StageNow | null {
  if (found) return { id: found.id, name: found.name, about: found.about };
  return name ? { id: null, name, about: null } : null;
}

export function stageOf(
  flow: FlowView,
  line: TeamLineView | null,
  sign: BuildSign,
  run: StepRun[],
): Stage {
  const view = narrowed(flow, line);
  const { found, name } = wanted([...view.line, ...view.fixers], sign, run);
  // A fixer stands beside the step it fixes: that one is lit.
  const lit = found?.fixes ? found.fixes.step : found?.id;
  const at = view.line.findIndex((one) => one.id === lit);
  return {
    steps: view.line.map((one, index) => ({
      id: one.id,
      name: one.name,
      mark: markOf(index, at),
    })),
    now: nowOf(found, name),
  };
}
