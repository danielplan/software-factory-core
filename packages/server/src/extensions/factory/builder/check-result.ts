// What the feature check found, as it gives it with its `finish` (done): each
// promise of the card with a verdict and what was seen, and only where they
// apply why the check was limited, the owner's word that no proof is needed,
// what was not checked, what the card in Review should say, and what to open
// for Try it. The factory decides from this and nothing else (not-proven.ts);
// it is kept with the card's runs (check-file.ts).

import { z } from "zod";

import { pictureIn } from "./pictures.ts";
import { ANSWER_KINDS } from "./review-marks.ts";

const words = (what: string) => z.string().trim().describe(what);
const maybe = (what: string) => words(what).optional();

const promise = z.object({
  promise: words("What the person must see or do, in one line."),
  verdict: z.enum(["proven", "not-proven"]),
  why: maybe("Why this verdict, in a line. Needed when not proven."),
  did: maybe("The exact steps, in the running product."),
  saw: maybe("What happened on screen. Needed when proven."),
  mocked: maybe("A stand-in you made: what, and how it differs."),
  doubts: z
    .array(z.number().int().positive())
    .optional()
    .describe("The numbers of the builder's doubts this promise answers."),
  screenshots: z
    .array(z.string().trim())
    .optional()
    .describe("The pictures' paths in the run's folder."),
  look_at: maybe("Not proven: what the owner would look at, in a few words."),
  try_it: maybe("Not proven: how the owner tries it, in one or two steps."),
  should_see: maybe("Not proven: what the owner sees when it works."),
});

export const CHECK_FIELDS = {
  promises: z
    .array(promise)
    .optional()
    .describe("done: every promise of the card, most important first."),
  limited: maybe(
    "done, only when nothing here could show a part: why, and what was left untried.",
  ),
  waived: maybe(
    "done, only when the owner wrote that no proof is needed: their words, and which promises they cover.",
  ),
  cause: z
    .object({
      verdict: z.enum(["corrected", "covered-up", "cant-tell"]),
      why: maybe("Not corrected: what covers it up, or could not be shown."),
    })
    .optional()
    .describe("done, a bug: was the cause corrected, or only covered up?"),
  not_checked: z
    .array(z.string().trim())
    .optional()
    .describe("done: what you did not cover that is no promise of the card."),
  next_step: z
    .object({
      answer: z.enum(ANSWER_KINDS),
      say: maybe("One or two plain sentences for the owner."),
      try_for_real: maybe("check-again: what the second check is to try."),
    })
    .optional()
    .describe("done: what the card in Review should do next."),
  try_it: z
    .object({
      open: maybe("The path of the page, starting with /."),
      set_up: maybe("The situation to make there."),
    })
    .optional()
    .describe("done: what Try it opens."),
};

export const CHECK_RESULT = z.object(CHECK_FIELDS);
export type CheckInput = z.infer<typeof CHECK_RESULT>;
export type CheckedPromise = z.infer<typeof promise>;
export type CheckResult = CheckInput & { promises: CheckedPromise[] };

function promiseProblems(
  copy: string,
  one: CheckedPromise,
  at: number,
): string[] {
  const name = `\`promises\` ${String(at + 1)}`;
  const problems: string[] = [];
  if (!one.promise) problems.push(`${name}: \`promise\`, in one line`);
  if (one.verdict === "proven" && !one.saw)
    problems.push(`${name}: \`saw\`, what you saw that proves it`);
  if (one.verdict === "not-proven" && !one.why)
    problems.push(`${name}: \`why\` it is not proven`);
  for (const path of one.screenshots ?? [])
    if (pictureIn(copy, path) === null)
      problems.push(`${name}: the screenshot \`${path}\` is not in your copy`);
  return problems;
}

function nextStepProblems(input: CheckInput): string[] {
  const next = input.next_step;
  if (!next) return [];
  const problems: string[] = [];
  if (next.answer !== "ready" && !next.say)
    problems.push("`next_step`: `say`, a plain sentence for the owner");
  if (next.answer === "check-again" && !next.try_for_real)
    problems.push("`next_step`: `try_for_real`, what the second check tries");
  if (
    next.answer === "broken" &&
    !input.promises?.some((one) => one.verdict === "not-proven")
  )
    problems.push(
      "`next_step`: `broken` needs the broken promise as `not-proven`",
    );
  return problems;
}

// A page of the product, never an address of another site.
const PATH = /^\/(?!\/)\S*$/;

// The builder's doubts no promise answers, a line each.
function doubtProblems(input: CheckInput, doubts: string[]): string[] {
  const answered = new Set(
    (input.promises ?? []).flatMap((one) => one.doubts ?? []),
  );
  return doubts.flatMap((doubt, at) =>
    answered.has(at + 1)
      ? []
      : [
          `\`promises\`: a verdict for the builder's doubt ${String(at + 1)} ("${doubt}"), with \`doubts: [${String(at + 1)}]\` on the promise that answers it`,
        ],
  );
}

// A bug's card: whether the check looks again, after sending it back.
export type BugCheck = { again: boolean };

function causeProblems(input: CheckInput, bug: BugCheck | undefined): string[] {
  if (!bug) return [];
  const cause = input.cause;
  if (!cause)
    return ["`cause`: for a bug, was it corrected or only covered up?"];
  if (cause.verdict !== "corrected" && !cause.why)
    return ["`cause`: `why`, what covers it up or could not be shown"];
  if (cause.verdict === "covered-up" && !bug.again)
    return [
      "`cause`: it is only covered up, so end `back` with what to correct",
    ];
  return [];
}

// What a check's `done` still lacks, a line each; none: it is whole.
export function checkProblems(
  input: CheckInput,
  copy: string,
  doubts: string[] = [],
  bug?: BugCheck,
): string[] {
  const promises = input.promises ?? [];
  const open = input.try_it?.open;
  return [
    ...(promises.length === 0 && !input.waived
      ? ["`promises`: every promise of the card, each with a verdict"]
      : []),
    ...promises.flatMap((one, at) => promiseProblems(copy, one, at)),
    ...doubtProblems(input, doubts),
    ...causeProblems(input, bug),
    ...nextStepProblems(input),
    ...(open && !PATH.test(open)
      ? ["`try_it`: `open` is a path of the product, starting with /"]
      : []),
  ];
}

// The result as it is kept: its pictures by their path in the copy.
export function checkResultOf(input: CheckInput, copy: string): CheckResult {
  return {
    ...CHECK_RESULT.parse(input),
    promises: (input.promises ?? []).map((one) => ({
      ...one,
      ...(one.screenshots
        ? {
            screenshots: one.screenshots.flatMap(
              (path) => pictureIn(copy, path) ?? [],
            ),
          }
        : {}),
    })),
  };
}

const LONGEST = 500;

// A check that had no way to look (no device, the app will not open): kept
// as a limited one, so the card goes to Review and is not stuck for it.
export function uncheckedResult(why: string): CheckResult {
  const said = why.replace(/\s+/g, " ").trim().slice(0, LONGEST);
  return {
    promises: [],
    limited: `The feature check could not look at this: ${said}\nTry it yourself before you merge.`,
  };
}
