// The typed finish: how every agent step of the build line ends. One of the
// results its ending offers (endings.ts), each with the fields the factory or
// the owner needs to know what to do next; the tool is refused, with what is
// missing in plain words, until they are all there. The answer the build line
// goes on with (a status and the words, with the finish and, for a question,
// its ask kept as hidden blocks) is made here.

import { Refused } from "../../../refused.ts";
import {
  checkProblems,
  type BugCheck,
  type CheckInput,
  checkResultOf,
  type CheckResult,
} from "./check-result.ts";
import { ANSWERS, type Ending, ENDINGS, type StepResult } from "./endings.ts";
import { type Finish, finishBlock } from "./finish-mark.ts";
import type { Answer } from "./line-tools.ts";
import { type Picture, pictureProblems, picturesOf } from "./pictures.ts";
import { type Ask, askMark } from "./protocol.ts";

// How a step ended: a stop as the Factory page knows it, or a result only
// the build line hears.
export type StepEnd =
  | Exclude<Finish, { result: "done" }>
  | {
      result: "done";
      description: string;
      // Nothing was changed, the card was done already.
      already?: boolean;
      // What the builder says it did not prove.
      notProven?: string[];
      // The pictures of what changed on screen.
      pictures?: Picture[];
      // What the feature check found.
      check?: CheckResult;
    }
  | { result: "back"; changes: string }
  | { result: "already_fixed"; description: string };

export type FinishInput = CheckInput & {
  result?: string;
  description?: string;
  already_done?: boolean;
  not_proven?: string[];
  pictures?: Picture[];
  changes?: string;
  done?: string;
  next?: string;
  question?: string;
  why?: string;
  answers?: { answer?: string; means?: string }[];
  suggested?: string;
  finished?: string;
  about_goal?: boolean;
  failed?: string;
  tried?: string;
  instead?: string;
  kobble_title?: string;
  kobble_what?: string;
  kobble_expected?: string;
  missing?: string;
};

// The session that ends: which results it may end with, and its copy.
export type Session = {
  ending: Ending;
  copy: string;
  // The builder's doubts a feature check must answer.
  doubts?: string[];
  // A feature check of a bug: its finish says how the cause was treated.
  bug?: BugCheck;
};

// What each result must have, by field, with what it is.
const REQUIRED: Record<StepResult, Record<string, string>> = {
  done: {
    description:
      "what was done (of a build: the pull request's description, about the whole card)",
  },
  back: {
    changes: "what to change, where, and the evidence, most important first",
  },
  already_fixed: {
    description: "which card fixed it (as #number) and what you saw",
  },
  continue: {
    done: "what is done so far",
    next: "the next concrete step",
  },
  needs_you: {
    question: "one question for the owner",
    why: "why you cannot decide it yourself",
    suggested: "the letter of the answer you recommend",
    finished: "what is already finished, so nothing is lost while it waits",
  },
  factory_problem: {
    failed: "what failed",
    tried: "what you tried",
    instead: "what you did instead",
  },
  gave_up: {
    done: "what is done",
    missing: "what is missing",
    why: "why you could not go on",
  },
};

const has = (value: unknown): boolean =>
  typeof value === "string" && value.trim() !== "";

function missingOf(
  input: FinishInput,
  result: StepResult,
  { ending, copy, doubts, bug }: Session,
): string[] {
  const record = input as Record<string, unknown>;
  const lacking = Object.entries(REQUIRED[result])
    .filter(([field]) => !has(record[field]))
    .map(([field, what]) => `\`${field}\`: ${what}`);
  if (result === "needs_you") lacking.push(...answersProblems(input));
  if (result === "factory_problem") lacking.push(...kobbleProblems(input));
  if (result === "done" && ending === "build")
    lacking.push(...pictureProblems(input.pictures, copy));
  if (result === "done" && ending === "check")
    lacking.push(...checkProblems(input, copy, doubts, bug));
  return lacking;
}

// A problem with Kobble itself has a title and what Kobble did, or neither.
function kobbleProblems(input: FinishInput): string[] {
  if (has(input.kobble_title) === has(input.kobble_what)) return [];
  return [
    "`kobble_title` and `kobble_what`: both, for a problem with Kobble itself; neither for the project's own",
  ];
}

function answersProblems(input: FinishInput): string[] {
  const answers = input.answers ?? [];
  const whole = answers.filter((one) => has(one.answer) && has(one.means));
  const problems: string[] = [];
  if (whole.length < ANSWERS.min || whole.length > ANSWERS.max)
    problems.push(
      `\`answers\`: ${String(ANSWERS.min)} to ${String(ANSWERS.max)} answers, each with \`answer\` and what it \`means\` in practice`,
    );
  else if (
    new Set(whole.map((one) => one.means?.trim().toLowerCase())).size < 2
  )
    problems.push("`answers`: the answers must mean different things");
  const keys = whole.map((_one, at) => String.fromCharCode(65 + at));
  if (
    has(input.suggested) &&
    !keys.includes((input.suggested ?? "").trim().toUpperCase())
  )
    problems.push(`\`suggested\`: one of ${keys.join(", ")}`);
  return problems;
}

const t = (value: string | undefined) => (value ?? "").trim();

function problemOf(input: FinishInput): Finish {
  const kobble = {
    title: t(input.kobble_title),
    what: t(input.kobble_what),
    expected: t(input.kobble_expected),
  };
  return {
    result: "factory_problem",
    failed: t(input.failed),
    tried: t(input.tried),
    instead: t(input.instead),
    ...(kobble.title ? { kobble } : {}),
  };
}

function doneOf(input: FinishInput, { ending, copy }: Session): StepEnd {
  const notProven = (input.not_proven ?? []).map(t).filter(Boolean);
  return {
    result: "done",
    description: t(input.description),
    ...(ending === "build" && input.already_done ? { already: true } : {}),
    ...(ending === "build" && notProven.length > 0 ? { notProven } : {}),
    ...(ending === "build" && input.pictures?.length
      ? { pictures: picturesOf(input.pictures, copy) }
      : {}),
    ...(ending === "check" ? { check: checkResultOf(input, copy) } : {}),
  };
}

// The finish, or a refusal saying what is missing.
export function checkFinish(input: FinishInput, session: Session): StepEnd {
  const offered: readonly StepResult[] = ENDINGS[session.ending];
  const result = offered.find((one) => one === input.result);
  if (!result)
    throw new Refused(
      `\`result\` must be one of ${offered.join(", ")}. Call finish again.`,
    );
  const lacking = missingOf(input, result, session);
  if (lacking.length > 0) {
    const list = lacking.map((line) => "- " + line).join("\n");
    throw new Refused(
      `Not finished: a \`${result}\` finish needs these, in plain words:\n${list}\nCall finish again with them.`,
    );
  }
  switch (result) {
    case "done":
      return doneOf(input, session);
    case "back":
      return { result, changes: t(input.changes) };
    case "already_fixed":
      return { result, description: t(input.description) };
    case "continue":
      return { result, done: t(input.done), next: t(input.next) };
    case "needs_you":
      return {
        result,
        question: t(input.question),
        why: t(input.why),
        answers: (input.answers ?? [])
          .filter((one) => has(one.answer) && has(one.means))
          .map((one, at) => ({
            key: String.fromCharCode(65 + at),
            answer: t(one.answer),
            means: t(one.means),
          })),
        suggested: t(input.suggested).toUpperCase(),
        finished: t(input.finished),
        ...(input.about_goal === true ? { goal: true as const } : {}),
      };
    case "factory_problem":
      return problemOf(input);
    case "gave_up":
      return {
        result,
        done: t(input.done),
        missing: t(input.missing),
        why: t(input.why),
      };
  }
}

function askOf(finish: Extract<Finish, { result: "needs_you" }>): Ask {
  return {
    about: "",
    where: finish.why,
    question: finish.question,
    answers: finish.answers,
    suggested: finish.suggested,
    ...(finish.goal ? { goal: finish.goal } : {}),
  };
}

// What the build line goes on with: the status it knows, and the words (for
// the card's comment) with the hidden blocks the Factory page reads.
export function finishAnswer(finish: StepEnd): Answer {
  switch (finish.result) {
    case "done":
      return {
        status: finish.already ? "already-done" : "done",
        text: finish.description,
        ...(finish.notProven ? { notProven: finish.notProven } : {}),
        ...(finish.pictures ? { pictures: finish.pictures } : {}),
        ...(finish.check ? { check: finish.check } : {}),
      };
    case "back":
      return { status: "back", text: finish.changes };
    case "already_fixed":
      return { status: "already-fixed", text: finish.description };
    default:
      return stopAnswer(finish);
  }
}

function stopAnswer(finish: Exclude<Finish, { result: "done" }>): Answer {
  const block = finishBlock(finish);
  switch (finish.result) {
    case "continue":
      return {
        status: "continue",
        text: `${finish.done}\n\nNext: ${finish.next}\n\n${block}`,
      };
    case "needs_you":
      return {
        status: "blocked",
        text: `${finish.question}\n\n${finish.why}\n\nFinished so far: ${finish.finished}\n\n${askMark(askOf(finish))}\n${block}`,
      };
    case "factory_problem":
      return {
        status: "setup",
        text: `${finish.failed}\n\nTried: ${finish.tried}\n\nInstead: ${finish.instead}\n\n${block}`,
      };
    case "gave_up":
      return {
        status: "failed",
        text: `${finish.why}\n\nDone: ${finish.done}\n\nMissing: ${finish.missing}\n\n${block}`,
      };
  }
}

// A turn that ended without a finish, even when asked again.
export const NO_FINISH: StepEnd = {
  result: "gave_up",
  done: "What it committed stays on the branch.",
  missing: "Not known: it did not say.",
  why: "It ended without saying why.",
};
