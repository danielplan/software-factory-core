// What the Testing pages read: the tests and the personas there are (GET
// /api/kobble/testing), Mimic's plan of a new run (POST
// /api/kobble/testing/plan), one test (GET /api/kobble/testing/test?id=) and
// a test once it is started (POST /api/kobble/testing).

import { z } from "zod";

import {
  TEST_STATUSES,
  testDaySchema,
  testStepSchema,
} from "../../../../core/src/kobble/persona-tests.ts";
import { kobblePersonaSchema } from "../../../../core/src/kobble/schemas.ts";
import type { TestPlan as ServedPlan } from "../../../../server/src/extensions/testing/plan.ts";
import type {
  TestPage as ServedPage,
  TestPersona as ServedPersona,
  TestRow as ServedRow,
  testsView,
} from "../../../../server/src/extensions/testing/views.ts";
import { faceSchema } from "./faces.ts";
import { signalRowSchema } from "./signals.ts";

const testPersonaSchema = z.object({
  id: kobblePersonaSchema.shape.id,
  name: z.string(),
  place: z.string(),
  about: z.string(),
  face: faceSchema,
}) satisfies z.ZodType<ServedPersona>;

const testRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  persona: testPersonaSchema.nullable(),
  people: z.array(testPersonaSchema),
  question: z.string().nullable(),
  answer: z.string().nullable(),
  status: z.enum(TEST_STATUSES),
  on: z.string(),
  started: z.string().nullable(),
  ended: z.string().nullable(),
  doing: z.string().nullable(),
  problem: z.string().nullable(),
  days: z.number(),
  stuck: z.number().nullable(),
  moments: z.array(z.enum(["ok", "surprise", "idea", "question", "bug"])),
  counts: z.object({ bug: z.number(), idea: z.number(), question: z.number() }),
}) satisfies z.ZodType<ServedRow>;

export const testsSchema = z.object({
  tests: z.array(testRowSchema),
  personas: z.array(testPersonaSchema),
}) satisfies z.ZodType<ReturnType<typeof testsView>>;

export const testPageSchema = z.object({
  test: z.object({
    ...testRowSchema.shape,
    stories: z.array(
      z.object({
        persona: z.string(),
        story: z.string(),
        dayTitles: z.array(z.string()),
        stuck: z.number().nullable(),
      }),
    ),
    errors: z.array(
      z.object({
        day: z.number(),
        text: z.string(),
        persona: z.string().optional(),
      }),
    ),
  }),
  moments: z.array(
    z.object({
      ...testStepSchema.shape,
      number: z.number(),
      signals: z.array(signalRowSchema),
    }),
  ),
  other: z.array(signalRowSchema),
}) satisfies z.ZodType<ServedPage>;

const planPersonSchema = z.object({
  id: z.string().nullable(),
  name: z.string(),
  place: z.string(),
  about: z.string(),
  face: faceSchema,
  story: z.string(),
  days: z.array(testDaySchema),
  locale: z.string().nullable(),
  timeZone: z.string().nullable(),
});

const planSchema = z.object({
  title: z.string(),
  question: z.string(),
  product: z.string().nullable(),
  app: z.string().nullable(),
  people: z.array(planPersonSchema),
}) satisfies z.ZodType<ServedPlan>;

export const planAnswerSchema = z.object({ plan: planSchema });

export const startedSchema = z.object({
  test: z.object({ id: z.string() }),
});

export type TestRow = z.infer<typeof testRowSchema>;
export type TestPersona = z.infer<typeof testPersonaSchema>;
export type TestPage = z.infer<typeof testPageSchema>;
export type TestMoment = TestPage["moments"][number];
export type TestPlan = z.infer<typeof planSchema>;
