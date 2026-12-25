// A step of the build line: what the builder does to a card between To do
// and where it ends, Review or Done. The drawn line is the whole logic: what
// is not a step or an arrow of it, the builder does not do. The runner walks
// the steps in order. A runner step is the
// factory's own code (take the card, sync with main, run the checks, open
// the pull request); an agent step is Claude Code following one skill. Each
// step passes or fails, and says what a failure does: a fixer step runs
// (resolve the conflict, fix the checks) and the step is tried again, the
// line goes back to an earlier step a few times, or the builder stops and
// asks on the card. Extensions add steps the way they add stages, by naming
// their neighbours, and may take the place of a step. An agent step is a
// turn of the job's one conversation, unless it keeps a conversation of its
// own (the feature check, so it does not judge work it remembers making).

import { z } from "zod";

const id = z.string().regex(/^[a-z][a-z0-9-]*$/);

// The phases the line is shown in, left to right.
export const FLOW_PHASES = [
  "prepare",
  "build",
  "verify",
  "test",
  "hand-over",
] as const;
export type FlowPhase = (typeof FLOW_PHASES)[number];

// The icons a step can be drawn with (the dashboard has one for each).
export const FLOW_ICONS = [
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
] as const;

// Where a step can end a card: the builder is done with it there.
export const FLOW_ENDS = ["review", "done"] as const;
export type FlowEnd = (typeof FLOW_ENDS)[number];

// What a failed step does: back to an earlier step, up to `rounds` times,
// then it asks (or, with `then`, the card ends in Review with why); or it
// asks at once. A step with a fixer fails into its fixer.
const failSchema = z.union([
  z.object({
    when: z.string().min(1),
    back: id,
    rounds: z.number().int().min(1),
    then: z.literal("review").optional(),
  }),
  z.object({ when: z.string().min(1), ask: z.literal(true) }),
]);

export const flowStepSchema = z.object({
  id,
  name: z.string().min(1),
  about: z.string().min(1),
  phase: z.enum(FLOW_PHASES),
  who: z.enum(["runner", "agent"]),
  icon: z.enum(FLOW_ICONS),
  // The skill an agent step follows.
  skill: id.optional(),
  // The page of the skill the step is pointed to, when not the whole of it
  // ("docs/red-tests.md").
  page: z.string().min(1).optional(),
  // The code behind the step, one file each, for the reader of the line.
  code: z.array(z.string().min(1)).default([]),
  // What the factory's own code does in the step, one line each.
  does: z.array(z.string().min(1)).default([]),
  // How long an agent step may take ("Up to 5 sessions").
  limit: z.string().min(1).optional(),
  fail: failSchema.optional(),
  // Another way the step ends that stops the card and asks the owner at
  // once, besides what `fail` does ("couldn't test": the feature check
  // could not click the feature through, so it never says "holds up").
  asksWhen: z.string().min(1).optional(),
  // The ways the step ends the card, each with where it ends ("merged",
  // "done"). The last step of a line ends every card it passes.
  ends: z
    .array(z.object({ when: z.string().min(1), to: z.enum(FLOW_ENDS) }))
    .default([]),
  // A fixer: runs only when the step named fails (`when` says how), and
  // then that step is tried again, up to `rounds` times. It sits beside the
  // line, not on it.
  fixes: z
    .object({
      step: id,
      when: z.string().min(1),
      rounds: z.number().int().min(1).default(1),
    })
    .optional(),
  // Runs only the first time the line reaches it: when a later step sends
  // the work back, the line passes it by on the way (a refactor, once).
  once: z.boolean().default(false),
  // Whose conversation an agent step is a turn of: the job's, shared with
  // the other steps, or its own, kept across its own rounds.
  conversation: z.enum(["job", "own"]).default("job"),
  // The step it takes the place of, when its extension is installed.
  replaces: id.optional(),
  after: z.array(id).default([]),
  before: z.array(id).default([]),
});

export type FlowStepSpec = z.infer<typeof flowStepSchema>;
export type FlowFail = z.infer<typeof failSchema>;
export type FlowStepFile = z.input<typeof flowStepSchema>;
