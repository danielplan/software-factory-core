// What the Factory page reads: the board's cards in their columns, what
// waits for the owner and what the builder does (GET /api/kobble/factory),
// and one card opened beside the board (GET /api/kobble/factory/card).

import { z } from "zod";

import {
  buildSignSchema,
  pauseReasonSchema,
  startedOnSchema,
} from "./build-sign.ts";
import type {
  Asking as ServedAsking,
  Finish as ServedFinish,
} from "../../../../server/src/api.ts";
import type { CardPanel as ServedPanel } from "../../../../server/src/extensions/factory/factory-card.ts";
import type {
  FactoryCard as ServedCard,
  FactoryView as Served,
} from "../../../../server/src/extensions/factory/factory-view.ts";

// What a card in Review should do next (the server's review-answer.ts).
const answerSchema = z.object({
  kind: z.enum(["ready", "safe", "try-first", "check-again", "broken"]),
  say: z.string(),
  tryReal: z.string(),
  tried: z.boolean(),
});

const cardTypeSchema = z.enum(["bug", "feature", "improvement"]);

const factoryCardSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  waitsFor: z.array(z.number()),
  from: z
    .object({
      exploration: z.string(),
      title: z.string(),
      key: z.string().nullable(),
    })
    .nullable(),
  fix: z.boolean(),
  type: cardTypeSchema.nullable(),
  pullRequest: z.string().nullable(),
  pullRequestState: z.enum(["open", "draft", "merged", "closed"]).nullable(),
  conflict: z.boolean(),
  // In Review with a feature check or something not seen: how many were not
  // seen, of how many promises (null without a proof list), the first one's
  // words, and what to do next (null for a card with no feature check).
  notSeen: z
    .object({
      count: z.number(),
      of: z.number().nullable(),
      line: z.string(),
      answer: answerSchema.nullable(),
    })
    .nullable(),
  // In Review: the design rules its run learned.
  learned: z.array(z.string()),
  // A merge or Resolve on it: where it is, or which one it waits for.
  merging: z
    .object({
      phase: z.enum([
        "waiting",
        "main",
        "settling",
        "tests",
        "fixing",
        "merging",
      ]),
      files: z.number().optional(),
      after: z.number().optional(),
      resolve: z.boolean(),
    })
    .nullable(),
  resolving: z.boolean(),
  hint: z.boolean(),
  unfinished: z.boolean(),
  planned: z.boolean(),
  estimate: z.string().nullable(),
  waitsForKobble: z.boolean(),
  builtBy: z.object({ who: z.string(), here: z.boolean() }).nullable(),
  sign: buildSignSchema.nullable(),
  startedOn: startedOnSchema.nullable(),
}) satisfies z.ZodType<ServedCard>;

// A card where the factory waits for the owner, and the question it asks.
const askingSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  text: z.string(),
  ask: z
    .object({
      about: z.string(),
      where: z.string(),
      question: z.string(),
      answers: z.array(
        z.object({ key: z.string(), answer: z.string(), means: z.string() }),
      ),
      suggested: z.string().nullable(),
    })
    .nullable(),
}) satisfies z.ZodType<ServedAsking>;

// How the builder's last session ended, from its typed finish.
const finishSchema = z.discriminatedUnion("result", [
  z.object({
    result: z.literal("done"),
    description: z.string(),
    already: z.boolean().optional(),
  }),
  z.object({
    result: z.literal("continue"),
    done: z.string(),
    next: z.string(),
  }),
  z.object({
    result: z.literal("needs_you"),
    question: z.string(),
    why: z.string(),
    answers: z.array(
      z.object({ key: z.string(), answer: z.string(), means: z.string() }),
    ),
    suggested: z.string(),
    finished: z.string(),
  }),
  z.object({
    result: z.literal("factory_problem"),
    failed: z.string(),
    tried: z.string(),
    instead: z.string(),
    kobble: z
      .object({ title: z.string(), what: z.string(), expected: z.string() })
      .optional(),
    sent: z.string().optional(),
  }),
  z.object({
    result: z.literal("gave_up"),
    done: z.string(),
    missing: z.string(),
    why: z.string(),
  }),
]) satisfies z.ZodType<ServedFinish>;

// A card the builder got stuck on: its last word, and since when.
const stuckSchema = askingSchema.extend({
  note: z.string(),
  since: z.string(),
  // Its branch is open by hand there; clean: nothing uncommitted.
  heldIn: z.object({ folder: z.string(), clean: z.boolean() }).nullish(),
  finish: finishSchema.nullish(),
});

export const factoryViewSchema = z.object({
  connected: z.boolean(),
  problem: z.string().nullable(),
  read: z.string().nullable(),
  orders: z.boolean(),
  columns: z.array(
    z.object({
      id: z.enum(["todo", "building", "review", "done"]),
      title: z.string(),
      cards: z.array(factoryCardSchema),
    }),
  ),
  waiting: z.array(askingSchema),
  stuck: z.array(stuckSchema),
  builder: z.object({
    on: z.boolean(),
    working: z.string().nullable(),
    cards: z.array(z.number()),
    now: z.record(z.number(), z.string()),
    trace: z.record(z.number(), z.array(z.string())),
  }),
  hold: z
    .object({ waitsFor: z.array(z.number()), next: z.array(z.number()) })
    .nullable(),
}) satisfies z.ZodType<Served>;

export const cardPanelSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  column: z.string(),
  building: z.boolean(),
  type: cardTypeSchema.nullable(),
  line: z.string().nullable(),
  about: z.string(),
  plan: z.string().nullable(),
  status: z.string(),
  pause: z
    .object({
      until: z.string(),
      reason: pauseReasonSchema.nullable(),
    })
    .nullable(),
  // What to do next, on top of the card in Review.
  answer: answerSchema.nullable(),
  // What was not seen: what, why in a few words, and how to try it.
  notSeen: z.array(
    z.object({
      what: z.string(),
      why: z.string(),
      tryIt: z.string(),
      see: z.string().optional(),
    }),
  ),
  // What the feature check lists as not checked, a line each.
  notChecked: z.array(z.string()),
  // The same as short steps to try: what to do, what should be seen.
  steps: z.array(
    z.object({
      id: z.number(),
      what: z.string(),
      doIt: z.string(),
      see: z.string(),
    }),
  ),
  proof: z
    .object({
      promises: z.array(
        z.object({
          promise: z.string(),
          verdict: z.enum(["proven", "not-proven"]),
          why: z.string(),
          short: z.string(),
          tryIt: z.string(),
          see: z.string().optional(),
          screenshots: z.array(z.object({ name: z.string(), url: z.string() })),
        }),
      ),
    })
    .nullable(),
  said: z.array(
    z.object({
      by: z.enum(["factory", "person"]),
      author: z.string(),
      // What kind of note the factory wrote (null for a person's words).
      note: z.string().nullable(),
      text: z.string(),
      at: z.string(),
    }),
  ),
  pullRequest: z
    .object({
      url: z.string(),
      state: z.string(),
      draft: z.boolean(),
      canMerge: z.boolean(),
    })
    .nullable(),
}) satisfies z.ZodType<ServedPanel>;

export type FactoryView = z.infer<typeof factoryViewSchema>;
export type FactoryCard = z.infer<typeof factoryCardSchema>;
export type CardPanel = z.infer<typeof cardPanelSchema>;

// A card's version tried in a copy ("Try it", GET /api/kobble/factory/try-it).
export const tryItViewSchema = z.object({
  canRun: z.boolean(),
  state: z.enum(["idle", "starting", "running", "failed"]),
  step: z.enum(["copy", "packages", "start", "situation"]).nullable(),
  url: z.string().nullable(),
  commit: z.string().nullable(),
  problem: z.string().nullable(),
  note: z.string().nullable(),
  until: z.string().nullable(),
});
export type TryItView = z.infer<typeof tryItViewSchema>;

// Whether this Kobble is a copy a card is being tried in.
export const tryingSchema = z.object({
  trying: z.object({ card: z.number(), commit: z.string() }).nullable(),
});
