// The build line as the page shows it (Factory › Flow): the steps of the
// installed extensions in order, the fixers beside them, and for each what
// it is, who does it (the runner or an agent), its skill, its limit and what
// a failure does (core flow.ts); and the team's own lines (lines.ts), each
// with the label a card carries to walk it and the steps it leaves out.

import {
  type Extension,
  type FlowEnd,
  type FlowPhase,
  FLOW_ICONS,
  lineLabel,
  orderFlow,
  type PlacedStep,
  type TeamLine,
} from "@software-factory/core";

export type FlowStepView = {
  id: string;
  name: string;
  about: string;
  phase: FlowPhase;
  who: "runner" | "agent";
  icon: (typeof FLOW_ICONS)[number];
  // The extension that adds it.
  by: string;
  skill: string | null;
  page: string | null;
  code: string[];
  does: string[];
  limit: string | null;
  // What a failure does: back to a step (up to `rounds` times), or ask.
  // `then`: the card ends there once the rounds are used up.
  fail: {
    when: string;
    back: string | null;
    rounds: number | null;
    then: FlowEnd | null;
  } | null;
  // Another way it ends that stops the card and asks the owner.
  asksWhen: string | null;
  // The ways it ends the card, and where.
  ends: { when: string; to: FlowEnd }[];
  // For a fixer: the step it fixes, when, and how many rounds.
  fixes: { step: string; when: string; rounds: number } | null;
  // The name of the step it takes the place of.
  replaces: string | null;
};

export type LineView = {
  id: string;
  name: string;
  about: string;
  // The label a card carries to walk it.
  label: string;
  // The ids of the default line's steps it leaves out.
  leaveOut: string[];
};

export type FlowView = {
  line: FlowStepView[];
  fixers: FlowStepView[];
  lines: LineView[];
};

function failOf(step: PlacedStep): FlowStepView["fail"] {
  const fail = step.fail;
  if (!fail) return null;
  if ("back" in fail)
    return {
      when: fail.when,
      back: fail.back,
      rounds: fail.rounds,
      then: fail.then ?? null,
    };
  return { when: fail.when, back: null, rounds: null, then: null };
}

function stepView(step: PlacedStep, all: PlacedStep[]): FlowStepView {
  return {
    id: step.id,
    name: step.name,
    about: step.about,
    phase: step.phase,
    who: step.who,
    icon: step.icon,
    by: step.by,
    skill: step.skill ?? null,
    page: step.page ?? null,
    code: step.code,
    does: step.does,
    limit: step.limit ?? null,
    fail: failOf(step),
    asksWhen: step.asksWhen ?? null,
    ends: step.ends,
    fixes: step.fixes ?? null,
    replaces: all.find((one) => one.id === step.replaces)?.name ?? null,
  };
}

export function flowView(
  installed: Extension[],
  lines: TeamLine[] = [],
): FlowView {
  const all = installed.flatMap((extension) =>
    extension.flow.map((step) => ({ ...step, by: extension.id })),
  );
  const { line, fixers } = orderFlow(installed);
  return {
    line: line.map((step) => stepView(step, all)),
    fixers: fixers.map((step) => stepView(step, all)),
    lines: lines.map((line) => ({ ...line, label: lineLabel(line.id) })),
  };
}
