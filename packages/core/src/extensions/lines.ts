// The team's own build lines, beside the one every card walks by default
// (flow.ts): kept in the factory's folder (factory/lines.json). A line has
// an id, a name, a line saying what it is for, and the agent steps of the
// default line it leaves out; a card walks it when it carries the line's
// label ("line: short"). The runner's steps (take the card, sync, the
// checks, the pull request) are never left out, so every card is still
// checked and goes through a pull request; neither is a step another kept
// step goes back to. A fixer goes with the step it fixes.

import { z } from "zod";

import type { FlowLine } from "./flow.ts";

export const LINES_FILE = "lines.json";

const id = z.string().regex(/^[a-z][a-z0-9-]*$/);

export const teamLineSchema = z.object({
  id,
  name: z.string().min(1),
  about: z.string().min(1),
  leaveOut: z.array(id),
});

export const linesFileSchema = z.object({
  lines: z.array(teamLineSchema),
});

export type TeamLine = z.infer<typeof teamLineSchema>;

// Steps the line had once: Build does both now. A line that still names one
// loads; the upgrade takes the name out.
export const RETIRED_STEPS = ["refactor", "record-learnings"];

// The label a card carries to walk the line.
export const lineLabel = (line: string) => `line: ${line}`;

// The line a card's labels choose, among the team's lines; none: the
// default line.
export function lineOf(labels: string[], lines: TeamLine[]): TeamLine | null {
  return lines.find((line) => labels.includes(lineLabel(line.id))) ?? null;
}

// What is wrong with a line on the default line: a step it names that is
// not there, a runner step, or a step a kept step goes back to.
export function lineProblems(flow: FlowLine, line: TeamLine): string[] {
  const out = new Set(line.leaveOut);
  return line.leaveOut.flatMap((step) => {
    const found = flow.line.find((one) => one.id === step);
    if (!found)
      return [
        `The line "${line.id}" leaves out "${step}", which is not a step of the build line.`,
      ];
    if (found.who === "runner")
      return [
        `The line "${line.id}" cannot leave out "${step}": the runner's steps keep every card checked.`,
      ];
    const back = flow.line.find(
      (one) =>
        !out.has(one.id) &&
        one.fail !== undefined &&
        "back" in one.fail &&
        one.fail.back === step,
    );
    return back
      ? [
          `The line "${line.id}" cannot leave out "${step}": "${back.id}" goes back to it.`,
        ]
      : [];
  });
}

// The default line without the steps the team's line leaves out, and
// without the fixers of those steps.
export function narrowFlow(flow: FlowLine, line: TeamLine): FlowLine {
  const out = new Set(line.leaveOut);
  return {
    line: flow.line.filter((step) => !out.has(step.id)),
    fixers: flow.fixers.filter(
      (fixer) => fixer.fixes === undefined || !out.has(fixer.fixes.step),
    ),
  };
}

// The line a card walks when it is built already and only main moved
// (Resolve or Merge, which the builder cuts further, and a card an older
// Kobble sent back with such an ask): the runner's
// steps, with the fixers of those (resolve the clash, fix the checks). No
// agent step builds or tries the feature again: the clash is
// settled, the checks run on all of it, and the pull request is updated.
export function catchUpFlow(flow: FlowLine): FlowLine {
  const line = flow.line.filter((step) => step.who === "runner");
  const kept = new Set(line.map((step) => step.id));
  return {
    line,
    fixers: flow.fixers.filter(
      (fixer) => fixer.fixes !== undefined && kept.has(fixer.fixes.step),
    ),
  };
}

// The team's lines from the file's contents, each checked on the default
// line: those that are right, and what is wrong with the others (and with
// the file). Two lines with one id: the first counts.
export function readLines(
  contents: unknown,
  flow: FlowLine,
): { lines: TeamLine[]; problems: string[] } {
  const parsed = linesFileSchema.safeParse(contents);
  if (!parsed.success)
    return {
      lines: [],
      problems: [
        `factory/${LINES_FILE} is not a list of lines: ${parsed.error.issues[0]?.message ?? "unreadable"}.`,
      ],
    };
  const lines: TeamLine[] = [];
  const problems: string[] = [];
  for (const read of parsed.data.lines) {
    const line = {
      ...read,
      leaveOut: read.leaveOut.filter((step) => !RETIRED_STEPS.includes(step)),
    };
    if (lines.some((one) => one.id === line.id)) {
      problems.push(`Two lines are called "${line.id}": the first counts.`);
      continue;
    }
    const wrong = lineProblems(flow, line);
    if (wrong.length > 0) problems.push(...wrong);
    else lines.push(line);
  }
  return { lines, problems };
}
