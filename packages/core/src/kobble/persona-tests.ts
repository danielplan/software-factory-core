// A persona's tests as files (store.ts): a persona lives a few days in the
// app before launch, and what surprised them becomes signals.

import { z } from "zod";

import { fromOneTask } from "./one-task-tests.ts";
import { PROTOTYPE_BRANCH } from "./prototype-fields.ts";
import { fileId, text, time } from "./schemas.ts";

export const TEST_STATUSES = ["queued", "running", "done", "failed"] as const;

// One moment of a test, from the persona's diary: on which day and at what
// time of their day, what they did, what they expected, whether that
// happened, what they said in their own words, and the picture of the
// screen then (a file in the test's folder).
export const testStepSchema = z.strictObject({
  day: z.number().int().positive().default(1),
  time: z.string().nullable().optional(),
  did: text,
  expected: text,
  asExpected: z.boolean(),
  note: z.string().optional(),
  shot: z.string().nullable().optional(),
  // Who lived this moment, in a test of several people; absent: the test's
  // first persona.
  persona: fileId.optional(),
});

// A day of a test: what kind of day it is ("Monday evening", "An ordinary
// Tuesday") and what happens to the persona in it, in plain words, never
// which buttons to press.
export const testDaySchema = z.strictObject({
  title: z.string(),
  situations: z.array(text).min(1),
});

// Someone else in the same test, with their own story and days.
export const testPersonSchema = z.strictObject({
  persona: fileId,
  story: z.string(),
  days: z.array(testDaySchema).min(1),
  locale: z.string().nullable().optional(),
  timeZone: z.string().nullable().optional(),
  stuck: z.number().int().positive().nullable().optional(),
});

// A test: a persona lives a few days in the app, following a story written
// for this test (who they are, how they work without the app, what they
// bring), on this computer only (never the live app); what surprised them
// becomes signals.
export const personaTestSchema = z.preprocess(
  fromOneTask,
  z.strictObject({
    id: fileId.regex(/^T-\d{4,}$/, "a test's id is T- and four digits"),
    persona: fileId,
    title: text,
    story: z.string(),
    days: z.array(testDaySchema).min(1),
    // Others who live their own days in the same test (persona, story and
    // days above are the first one's).
    others: z.array(testPersonSchema).optional(),
    // What the team wanted to find out, and what the days answered; an
    // answer of null: the days did not show it.
    question: z.string().optional(),
    answer: z.string().nullable().optional(),
    // What it ran on: the app as it is now (main), or a prototype's branch.
    on: z.union([z.literal("main"), z.string().regex(PROTOTYPE_BRANCH)]),
    // The product (app) it tried, when the factory has more than one; none
    // for the first product with a web address.
    product: fileId.nullable().optional(),
    // The language and time zone the persona's browser uses (it-IT,
    // Europe/Rome); the browser's own when not given.
    locale: z.string().nullable().optional(),
    timeZone: z.string().nullable().optional(),
    status: z.enum(TEST_STATUSES),
    started: time.nullable(),
    ended: time.nullable(),
    steps: z.array(testStepSchema),
    // While it runs: the moment the persona is on, in their words ("Step
    // 3: choosing a delivery slot").
    doing: z.string().nullable().optional(),
    signals: z.array(fileId),
    // Why it failed, in plain words.
    problem: z.string().nullable(),
    // The day the persona got stuck on and could not go on, as the person
    // would; the days after it were not lived.
    stuck: z.number().int().positive().nullable().optional(),
    // What the browser reported as errors, day by day (its console).
    errors: z
      .array(
        z.strictObject({
          day: z.number().int().positive(),
          text,
          // Whose day; none is the first person's.
          persona: z.string().optional(),
        }),
      )
      .optional(),
  }),
);

export type PersonaTest = z.infer<typeof personaTestSchema>;
export type TestStep = z.infer<typeof testStepSchema>;
export type TestDay = z.infer<typeof testDaySchema>;
export type TestPersonDays = z.infer<typeof testPersonSchema>;

// Everyone in a test, the first one first.
export function peopleOf(
  test: Pick<
    PersonaTest,
    "persona" | "story" | "days" | "others" | "locale" | "timeZone" | "stuck"
  >,
): TestPersonDays[] {
  const { persona, story, days, locale, timeZone, stuck } = test;
  return [
    { persona, story, days, locale, timeZone, stuck },
    ...(test.others ?? []),
  ];
}
