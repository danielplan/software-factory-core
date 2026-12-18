// Before Fix makes a card: the builder takes a quick, read-only look at the
// code and says back what it would do (guide fix-plan.md), so the team can
// agree or correct it. One signal, or a group Sieve put together: one plan,
// one card for all of them. The plan goes into the card as its agreed plan, so
// the builder does not plan again. Nothing is kept until the card is made.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Claude,
  type KobbleSignal,
  type PersonaTest,
  reproText,
  type TryOut,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { seenText } from "./try-out-card.ts";

const TIME_LIMIT_MS = 4 * 60_000;

export const fixPlanSchema = z.object({
  title: z.string().trim().min(1).max(120),
  happens: z.string().trim().min(1),
  cause: z.string().trim().min(1),
  change: z.array(z.string().trim().min(1)).min(1).max(6),
  check: z.string().trim().min(1),
});

export type FixPlan = z.infer<typeof fixPlanSchema>;

// What the page sends with Fix (the plan agreed to) and with a correction
// (the plan before, and what to change in it); each left out is none.
export const fixAskedSchema = z.object({
  plan: fixPlanSchema.nullable().catch(null).default(null),
  before: fixPlanSchema.nullable().catch(null).default(null),
  correction: z.string().trim().min(1).nullable().catch(null).default(null),
});

// Where a test found it: how to reproduce it, when it was recorded (the
// exact values, what the app answered); else what the persona did,
// expected and said there.
export function momentOf(
  signal: KobbleSignal,
  test: PersonaTest | null,
): string {
  const step = signal.step;
  if (!step) return "";
  if (signal.repro) return reproText(signal.repro);
  const moment = test?.steps[step.number - 1];
  return [
    `Where it happened (test ${step.test}, moment ${String(step.number)}):`,
    `- They did: ${step.did}`,
    ...(moment
      ? [
          `- They expected: ${moment.expected}`,
          ...(moment.note ? [`- They said: ${moment.note}`] : []),
        ]
      : []),
  ].join("\n");
}

// What a card may say a signal said. An interview's signal says Sieve's
// summary and that it is from an interview: never the person's words, and
// no name.
export function cardWords(signal: KobbleSignal): string {
  return signal.source === "interview"
    ? (signal.summary ?? "Something came up in an interview.")
    : signal.text;
}

// Where a card says a signal comes from.
export function cardSource(signal: KobbleSignal): string {
  if (signal.source === "interview") return "an interview";
  return signal.source === "app" ? "the app" : signal.source;
}

// A signal, and the test it came from when a test found it.
export type Heard = { signal: KobbleSignal; test: PersonaTest | null };

// What the builder is told about the signals: one, or a group to fix with
// one card.
function signalsText(heard: Heard[]): string[] {
  const [only] = heard;
  if (heard.length === 1 && only)
    return [
      `The signal (${only.signal.type}, from ${cardSource(only.signal)}):\n${cardWords(only.signal)}`,
      momentOf(only.signal, only.test),
    ];
  return [
    `The team fixes these ${String(heard.length)} signals with one card:`,
    ...heard.map(({ signal, test }, index) =>
      [
        `${String(index + 1)}. (${signal.type}, from ${cardSource(signal)}) ${cardWords(signal)}`,
        momentOf(signal, test),
      ]
        .filter(Boolean)
        .join("\n"),
    ),
  ];
}

export async function planFix(
  options: { claude: Claude; project: string },
  asked: {
    heard: Heard[];
    before?: FixPlan | null;
    correction?: string | null;
    tryOut?: TryOut | null;
  },
): Promise<FixPlan> {
  const { heard, before, correction } = asked;
  const prompt = [
    ...signalsText(heard),
    seenText(asked.tryOut),
    before && correction
      ? `Your plan before:\n${JSON.stringify(before, null, 2)}\n\nThe team's correction:\n${correction}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const result = await options.claude.run({
    agent: "sorter",
    cwd: options.project,
    prompt,
    readOnly: true,
    tools: ["Read", "Grep", "Glob"],
    deny: ["Read(**/.env*)"],
    instructions: readFileSync(join(guidesFolder, "fix-plan.md"), "utf8"),
    session: { id: randomUUID(), resume: false },
    once: true,
    timeLimitMs: TIME_LIMIT_MS,
    onActivity: () => {},
  });
  if (!result.ok)
    throw new Refused(
      `The builder could not look at it: ${result.error ?? "no reason given"}.`,
    );
  const said = result.text;
  try {
    return fixPlanSchema.parse(
      JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)),
    );
  } catch {
    throw new Refused("The builder's plan could not be read. Try again.");
  }
}

// The plan as the card's agreed plan.
export function planText(plan: FixPlan): string {
  return [
    "### What happens",
    plan.happens,
    "",
    "### Likely cause",
    plan.cause,
    "",
    "### What to change",
    ...plan.change.map((one) => `- ${one}`),
    "",
    "### How we'll know",
    plan.check,
  ].join("\n");
}
