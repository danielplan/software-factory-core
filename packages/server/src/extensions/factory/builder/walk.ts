// The builder walks a card's build line (core flow.ts): each step in turn,
// and what a step's outcome says next. A step passes (on to the next), stops
// the card (a question for the owner, or a person works on it by hand), or
// fails with a report. A failed step with a fixer runs the fixer with the
// report and is tried again, up to the fixer's rounds; one that goes back
// sends the report to the earlier step and walks on from there, up to its
// rounds, passing by a step that runs once; any other failure, or rounds
// used up, stops the card. A step may also end the card itself (Review or
// Done): nothing runs after it. Kept apart
// from what each step does (build-line.ts), so it is checked on its own.

import type { FlowEnd, FlowLine, PlacedStep } from "@software-factory/core";

import type { RunReason } from "./build-runs.ts";
import { type Note, ownerAsk } from "./protocol.ts";

export type Outcome =
  | { kind: "pass" }
  // `expected`: going back is a normal step of the run, not something that
  // went wrong (the code changed since its tests).
  | { kind: "fail"; report: string; expected?: boolean }
  | {
      kind: "stop";
      text: string;
      note: Note;
      reason?: RunReason;
      // No question, something went wrong: tried again first (retries.ts).
      again?: boolean;
    }
  // The step ended the card: it is in Review or Done now.
  | { kind: "end"; to: FlowEnd }
  // Nothing more for the builder: a person works on it by hand.
  | { kind: "left" };

// An agent's answer as the step's outcome.
export function outcomeOf(
  answer: { status: string; text: string },
  setupReason?: RunReason,
): Outcome {
  if (answer.status === "done") return { kind: "pass" };
  if (answer.status === "back") return { kind: "fail", report: answer.text };
  if (answer.status === "continue")
    return setupStop(
      answer.text || "The session ended without a word, twice asked to go on.",
      setupReason,
    );
  const note = stopNote(answer);
  return note === "setup-failed"
    ? setupStop(answer.text, setupReason)
    : {
        kind: "stop",
        text: answer.text,
        note,
        ...(note === "failed" ? { again: true } : {}),
      };
}

export function setupStop(text: string, reason?: RunReason): Outcome {
  return {
    kind: "stop",
    text,
    note: "setup-failed",
    again: true,
    ...(reason ? { reason } : {}),
  };
}

function stopNote(answer: { status: string; text: string }): Note {
  if (answer.status === "blocked" && ownerAsk(answer.text)) return "blocked";
  return ["blocked", "setup"].includes(answer.status)
    ? "setup-failed"
    : "failed";
}

// What comes to a step: the report it was sent (back) with, and which
// round of a fixer this is.
export type StepInput = { report: string | null; round: number };

export type Walked =
  | { kind: "done" }
  | {
      kind: "stop";
      text: string;
      note: Note;
      reason?: RunReason;
      // No question, something went wrong: tried again first (retries.ts).
      again?: boolean;
    }
  | { kind: "left" }
  | { kind: "end"; to: FlowEnd }
  // Rounds used up, or a failure with nowhere to go: the step, its report.
  | { kind: "failed"; step: PlacedStep; report: string };

export type RunStep = (step: PlacedStep, input: StepInput) => Promise<Outcome>;

type Next =
  | { walk: "on"; at: number; input: StepInput }
  | { walk: "end"; walked: Walked };

const FIRST: StepInput = { report: null, round: 1 };

// `resumeAt`: the step an earlier job stopped at, the owner has answered:
// the agent's steps before it did their work already, so the walk goes on
// at it (what the runner does first, taking the card and syncing it with
// main, is done again).
export async function walkLine(
  flow: FlowLine,
  run: RunStep,
  resumeAt: string | null = null,
): Promise<Walked> {
  // The agent's steps an earlier job did, each skipped once.
  const done = new Set(
    flow.line
      .slice(
        0,
        Math.max(
          0,
          flow.line.findIndex((one) => one.id === resumeAt),
        ),
      )
      .filter(isAgent)
      .map((one) => one.id),
  );
  const rounds = new Map<string, number>();
  const counted = (id: string) => {
    const n = (rounds.get(id) ?? 0) + 1;
    rounds.set(id, n);
    return n;
  };
  let at = 0;
  let input = FIRST;
  const passed = new Set<string>();
  while (at < flow.line.length) {
    const step = flow.line[at];
    if (!step) break;
    if (done.delete(step.id) || (step.once && passed.has(step.id))) {
      passed.add(step.id);
      at += 1;
      continue;
    }
    const outcome = await run(step, input);
    if (outcome.kind === "pass") {
      passed.add(step.id);
      at += 1;
      input = FIRST;
      continue;
    }
    if (outcome.kind !== "fail") return outcome;
    const next = await afterFailing(flow, step, outcome.report, counted, run);
    if (next.walk === "end") return next.walked;
    at = next.at === -1 ? at : next.at;
    input = next.input;
  }
  return { kind: "done" };
}

// Where a failed step leads: its fixer and the step again, an earlier step,
// or the end of the walk.
async function afterFailing(
  flow: FlowLine,
  step: PlacedStep,
  report: string,
  counted: (id: string) => number,
  run: RunStep,
): Promise<Next> {
  const failed: Next = {
    walk: "end",
    walked: { kind: "failed", step, report },
  };
  const fixer = flow.fixers.find((one) => one.fixes?.step === step.id);
  if (fixer?.fixes) {
    const round = counted(fixer.id);
    if (round > fixer.fixes.rounds) return failed;
    const fixed = await run(fixer, { report, round });
    if (fixed.kind === "pass") return { walk: "on", at: -1, input: FIRST };
    if (fixed.kind === "fail") return failed;
    return { walk: "end", walked: fixed };
  }
  const fail = step.fail;
  if (!fail || !("back" in fail)) return failed;
  const back = flow.line.findIndex((one) => one.id === fail.back);
  if (back < 0 || counted(step.id) > fail.rounds) return failed;
  return { walk: "on", at: back, input: { report, round: 1 } };
}

const isAgent = (step: PlacedStep) => step.who === "agent";
