// The build line the Factory › Flow tab draws, as the state carries it: the
// installed extensions' steps in order and the fixers beside them.

import { z } from "zod";

import type { SkillText as ServedSkill } from "../../../../server/src/extensions/factory/skill-text.ts";
import type { FlowView as Served } from "../../../../server/src/flow-view.ts";
import type { runsView } from "../../../../server/src/extensions/factory/builder/build-runs.ts";

type ServedRuns = ReturnType<typeof runsView>;

const flowStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  about: z.string(),
  phase: z.enum(["prepare", "build", "verify", "test", "hand-over"]),
  who: z.enum(["runner", "agent"]),
  icon: z.enum([
    "inbox",
    "merge",
    "conflict",
    "code",
    "sparkles",
    "checks",
    "wrench",
    "eye",
    "person",
    "book",
    "pull-request",
    "decision",
  ]),
  by: z.string(),
  skill: z.string().nullable(),
  page: z.string().nullable(),
  code: z.array(z.string()),
  does: z.array(z.string()),
  limit: z.string().nullable(),
  fail: z
    .object({
      when: z.string(),
      back: z.string().nullable(),
      rounds: z.number().nullable(),
      // Where the card ends once the rounds are used up.
      then: z.enum(["review", "done"]).nullable(),
    })
    .nullable(),
  asksWhen: z.string().nullable(),
  ends: z.array(z.object({ when: z.string(), to: z.enum(["review", "done"]) })),
  fixes: z
    .object({ step: z.string(), when: z.string(), rounds: z.number() })
    .nullable(),
  replaces: z.string().nullable(),
});

export const flowViewSchema = z.object({
  line: z.array(flowStepSchema),
  fixers: z.array(flowStepSchema),
  // The team's own lines: the label a card carries, the steps left out.
  lines: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      about: z.string(),
      label: z.string(),
      leaveOut: z.array(z.string()),
    }),
  ),
}) satisfies z.ZodType<Served>;

export type FlowView = z.infer<typeof flowViewSchema>;
export type FlowStep = FlowView["line"][number];
export type TeamLineView = FlowView["lines"][number];
export type FlowPhase = FlowStep["phase"];
export type FlowIcon = FlowStep["icon"];

// What a skill of the line says (GET /api/kobble/factory/skill?name=…).
export const skillTextSchema = z.object({
  name: z.string(),
  text: z.string(),
  pages: z.array(z.object({ name: z.string(), text: z.string() })),
}) satisfies z.ZodType<ServedSkill>;

const stepRunSchema = z.object({
  step: z.string(),
  outcome: z.enum(["now", "passed", "failed", "stopped"]),
  at: z.string(),
  note: z.string().nullable(),
});

// Each card's last run, step by step, and the failures over the last runs
// (GET /api/kobble/factory/runs).
export const runsViewSchema = z.object({
  last: z.record(z.string(), z.array(stepRunSchema)),
  failures: z.record(z.string(), z.number()),
}) satisfies z.ZodType<ServedRuns>;

export type StepRun = z.infer<typeof stepRunSchema>;
