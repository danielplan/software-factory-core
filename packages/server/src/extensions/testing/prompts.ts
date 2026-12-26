// What Mimic is asked while a test runs, and how its answers are read: one
// day lived as the persona (Part 1) and the analyst's signals (Part 2). The
// plan (Part 0) is plan.ts. The method is the persona-test skill.

import { readFileSync } from "node:fs";
import { basename, join } from "node:path";

import type {
  KobblePersona,
  PersonaTest,
  Repro,
  TestDay,
  TestStep,
} from "@software-factory/core";
import { skillsFolder } from "@software-factory/skills";
import { z } from "zod";

import { TestProblem } from "../../kobble/browser.ts";
import type { NewSignal } from "../../plugs/signals.ts";

export const daySchema = z.object({
  title: z.string(),
  situations: z.array(z.string().trim().min(1)).min(1),
});

const diarySchema = z.object({
  // The persona could not go on, as the person would (no way in, nothing
  // works): the days after this one are not lived.
  stuck: z.boolean().optional(),
  steps: z.array(
    z.object({
      time: z.string().nullable().optional(),
      did: z.string().min(1),
      expected: z.string().min(1),
      asExpected: z.boolean(),
      note: z.string().optional(),
      shot: z.string().nullable().optional(),
    }),
  ),
});

const findingsSchema = z.object({
  // What the days answered to the team's question; null: they did not.
  answer: z.string().trim().nullable().optional(),
  signals: z.array(
    z.object({
      type: z.enum(["bug", "idea", "question"]),
      text: z.string().trim().min(1),
      // The diary's moment it happened at, from 1 over all the days.
      step: z.number().int().nullable().optional(),
    }),
  ),
});

// A day's diary as the test's steps: each picture by its file's name (also
// when the diary gives its whole path), only when the browser saved it.
export function diaryOf(
  said: string,
  day: number,
  saved: (shot: string) => boolean,
): { steps: TestStep[]; stuck: boolean } {
  const diary = answerOf(said, diarySchema, "diary");
  const steps = diary.steps.map((step) => {
    const shot = step.shot ? basename(step.shot) : null;
    return {
      day,
      time: step.time ?? null,
      did: step.did,
      expected: step.expected,
      asExpected: step.asExpected,
      ...(step.note ? { note: step.note } : {}),
      shot: shot && saved(shot) ? shot : null,
    };
  });
  return { steps, stuck: diary.stuck === true };
}

// The line the persona agent writes before each moment: "Step 3: …".
const STEP_LINE = /^Step (\d+):(.*)$/gm;

const lines = (items: string[]) => items.map((one) => `- ${one}`).join("\n");

// Part 1: one day, with the story, what happens in it, what they did on
// the days before, and where the app runs.
export function dayPrompt(today: {
  story: string;
  // How many days this person lives.
  of: number;
  persona: KobblePersona;
  app: string;
  // The folder the screenshots go to, as a whole path: the browser saves
  // a bare name beside the agent's own folder, not there.
  shots: string;
  number: number;
  // Which person of the test, from 0: their pictures have their own names.
  person: number;
  day: TestDay;
  before: TestStep[];
}): string {
  const { story, of, persona, app, shots, number, day, before } = today;
  const own = today.person > 0 ? `p${String(today.person + 1)}-` : "";
  const name = `${own}d${String(number)}`;
  const where = join(shots, `${name}-<step>.png`);
  const kind = day.title ? `: ${day.title}` : "";
  const done = before.map((step) => `Day ${String(step.day)}: ${step.did}`);
  return [
    "Part 1: live the day as the persona.",
    who(persona),
    `Your story:\n${story}`,
    `Day ${String(number)} of ${String(of)}${kind}. What happens:\n${lines(day.situations)}`,
    before.length > 0
      ? `What you did on the days before:\n${lines(done)}`
      : "This is your first day with the app.",
    `The app runs at ${app}. Open it in the browser. After every step, call browser_take_screenshot with filename ${where} (${name}-1.png, ${name}-2.png …, always in that folder), and put the file's name (${name}-1.png) in the step's shot.`,
  ].join("\n\n");
}

// Part 2: the diary of all the days of everyone, its moments numbered from
// 1, and the requests that failed meanwhile ("Moment 5: POST … → 400: …").
export function analystPrompt(
  test: PersonaTest,
  people: { persona: KobblePersona; story: string }[],
  steps: TestStep[],
  failed: string[] = [],
): string {
  const errors = (test.errors ?? []).map(
    (error) => `Day ${String(error.day)}: ${error.text}`,
  );
  return [
    "Part 2: the analyst.",
    ...people.map(
      ({ persona, story }) =>
        `${who(persona)}\nTheir story (persona ${persona.id}):\n${story}`,
    ),
    ...(test.question
      ? [
          `The team wanted to find out: ${test.question}\nAdd \`answer\`: one sentence from what the diary shows, or null when the days did not show it.`,
        ]
      : []),
    `The diary, its moments numbered from 1 over all the days:\n${JSON.stringify({ steps }, null, 2)}`,
    errors.length > 0
      ? `What the browser reported as errors meanwhile:\n${lines(errors)}`
      : "The browser reported no errors.",
    ...(failed.length > 0
      ? [`What the app answered when a request failed:\n${lines(failed)}`]
      : []),
  ].join("\n\n");
}

// The analyst's signals, each at its moment when the diary has it; a bug
// with how to reproduce it, when there is a recording.
export function findingsOf(
  said: string,
  of: {
    test: PersonaTest;
    steps: TestStep[];
    at: string;
    repro?: (moment: number) => Repro | null;
  },
): { signals: NewSignal[]; answer: string | null } {
  const read = answerOf(said, findingsSchema, "signals");
  const signals = read.signals.map((signal): NewSignal => {
    const step = signal.step ? of.steps[signal.step - 1] : undefined;
    const repro =
      signal.type === "bug" && step && signal.step
        ? of.repro?.(signal.step)
        : null;
    return {
      type: signal.type,
      source: "test" as const,
      sourceId: null,
      customer: null,
      persona: step?.persona ?? of.test.persona,
      at: of.at,
      text: signal.text,
      status: "new" as const,
      ...(step && signal.step
        ? { step: { test: of.test.id, number: signal.step, did: step.did } }
        : {}),
      ...(repro ? { repro } : {}),
      to: null,
    };
  });
  return { signals, answer: of.test.question ? read.answer || null : null };
}

// The persona-test skill, as the agents read it.
export function personaTestSkill(): string {
  return readFileSync(join(skillsFolder, "persona-test", "SKILL.md"), "utf8");
}

// The number of the last "Step N: …" line written so far, or null.
export function stepNumber(text: string): number | null {
  const last = [...text.matchAll(STEP_LINE)].at(-1);
  return last ? Number(last[1]) : null;
}

// The last "Step N: …" line written so far, as "Step N: …", or null.
export function stepNow(text: string): string | null {
  const lines = [...text.matchAll(STEP_LINE)];
  const last = lines.at(-1);
  return last ? `Step ${last[1] ?? ""}: ${(last[2] ?? "").trim()}` : null;
}

export function who(persona: KobblePersona): string {
  return [
    `You are ${persona.name}`,
    persona.place && `(${persona.place})`,
    persona.about && `: ${persona.about}`,
  ]
    .filter(Boolean)
    .join(" ");
}

// The JSON at the end of an answer, checked; when it does not fit, the
// problem says so (a TestProblem while a test runs, Refused for a draft).
export function answerOf<T>(
  said: string,
  schema: z.ZodType<T>,
  what: string,
  Problem: new (message: string) => Error = TestProblem,
): T {
  const start = said.indexOf("{");
  const end = said.lastIndexOf("}");
  try {
    return schema.parse(JSON.parse(said.slice(start, end + 1)));
  } catch {
    throw new Problem(`The kobold's ${what} could not be read.`);
  }
}
