// What the Factory page reads: the board's cards in their columns, what
// waits for the owner and what the builder does (GET /api/kobble/factory),
// and one card opened beside the board (GET /api/kobble/factory/card).

import { z } from "zod";
import { provenSchema } from "./proven.ts";

import { haltSchema } from "./halt.ts";
import { simulatorSchema } from "./phone.ts";

import { mergingSchema } from "./work.ts";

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

const fixMarksSchema = z.array(z.enum(["auto-fix", "recurring"]));

const cardTypeSchema = z.enum(["bug", "feature", "improvement"]);

// Mimic's run on the open lines of a card in Review; `computer` names another
// computer, none: this one.
const openRunSchema = z.object({
  phase: z.enum(["waiting", "running"]),
  count: z.number(),
  computer: z.string().nullable(),
});

const computerKindSchema = z.enum(["mac", "windows", "linux"]);

// Try it's word, and with "needs you" what the person reads beside it.
const verdictSchema = z.object({
  word: z.enum(["works", "broken", "needs you"]),
  say: z.string(),
  since: z.string().optional(),
  gets: z.string().optional(),
  advice: z.string().optional(),
  change: z.string().optional(),
});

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
  marks: fixMarksSchema,
  pullRequest: z.string().nullable(),
  pullRequestState: z.enum(["open", "draft", "merged", "closed"]).nullable(),
  conflict: z.boolean(),
  // In Review and Done: how much of the card's page is ticked, what is open,
  // and Try it's word.
  proven: provenSchema.nullable(),
  verdict: verdictSchema.nullable(),
  merging: mergingSchema.nullable(),
  openRun: openRunSchema.nullable().optional(),
  resolving: z.boolean(),
  hint: z.boolean(),
  answered: z.string().nullable(),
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
  since: z.string().optional(),
  ask: z
    .object({
      about: z.string(),
      where: z.string(),
      question: z.string(),
      answers: z.array(
        z.object({ key: z.string(), answer: z.string(), means: z.string() }),
      ),
      suggested: z.string().nullable(),
      kind: z.enum(["decide", "need", "cant"]).optional(),
      more: z.string().optional(),
      // A newer decision overtook the card: its words are the page's.
      overtaken: z.literal(true).optional(),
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
    held: z.literal(true).optional(),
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
  halt: haltSchema.nullish(),
});

// A card whose merge or Resolve stopped and asks nothing.
const haltedSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  halt: haltSchema,
  since: z.string().optional(),
});

export const factoryViewSchema = z.object({
  connected: z.boolean(),
  problem: z.string().nullable(),
  read: z.string().nullable(),
  orders: z.boolean(),
  merges: z.boolean(),
  columns: z.array(
    z.object({
      id: z.enum(["todo", "building", "review", "done"]),
      title: z.string(),
      cards: z.array(factoryCardSchema),
    }),
  ),
  waiting: z.array(askingSchema),
  halted: z.array(haltedSchema),
  stuck: z.array(stuckSchema),
  builder: z.object({
    on: z.boolean(),
    working: z.string().nullable(),
    cards: z.array(z.number()),
    now: z.record(z.number(), z.string()),
    trace: z.record(z.number(), z.array(z.string())),
    trying: z.array(z.number()).optional(),
  }),
  hold: z
    .object({ waitsFor: z.array(z.number()), next: z.array(z.number()) })
    .nullable(),
}) satisfies z.ZodType<Served>;

export const cutOffSchema = z.object({
  at: z.string(),
  cause: z.enum(["stopped", "restarted", "crashed", "switched-off", "unknown"]),
});

export const cardPanelSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  column: z.string(),
  building: z.boolean(),
  type: cardTypeSchema.nullable(),
  marks: fixMarksSchema,
  line: z.string().nullable(),
  about: z.string(),
  plan: z.string().nullable(),
  status: z.string(),
  cutOff: cutOffSchema.nullable().default(null),
  pause: z
    .object({
      until: z.string(),
      reason: pauseReasonSchema.nullable(),
    })
    .nullable(),
  // In Review: the card's page as whoever tried it wrote it, what it
  // proves (none without marked lines) and Mimic's word.
  page: z
    .object({
      title: z.string().nullable(),
      intro: z.string(),
      lines: z.array(
        z.object({
          result: z.enum(["failed", "partly", "untried", "works"]),
          text: z.string(),
          body: z.string(),
          needs: computerKindSchema.optional(),
          person: z.literal(true).optional(),
          seen: z
            .object({
              by: z.enum(["mimic", "owner"]),
              computer: z.string(),
              kind: computerKindSchema.nullable(),
              commit: z.string().optional(),
              changed: z.literal(true).optional(),
            })
            .optional(),
        }),
      ),
      after: z.string(),
      // A phone app tried without a simulator, and why.
      browserOnly: z
        .enum([
          "setup",
          "memory",
          "own-build",
          "busy",
          "start",
          "crashed",
          "app",
          "read",
          "late",
        ])
        .optional(),
    })
    .nullable(),
  proven: provenSchema.nullable(),
  verdict: verdictSchema.nullable(),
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
  // In Review: this computer, and Mimic's run on the open lines.
  openLines: z
    .object({
      computer: z.string(),
      kind: computerKindSchema.nullable(),
      run: openRunSchema.nullable(),
    })
    .nullable()
    .default(null),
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
// The web version of every product with a page, the phone app's first.
const screens = z.array(z.object({ name: z.string(), url: z.string() }));
const tryPhoneSchema = z.union([
  z.object({
    screens,
    url: z.string(),
    qr: z.object({ size: z.number(), path: z.string() }),
  }),
  z.object({
    screens,
    cannot: z.enum(["devices-off", "no-network", "expo-go"]),
  }),
]);
export type TryPhone = z.infer<typeof tryPhoneSchema>;

export const tryItViewSchema = z.object({
  canRun: z.boolean(),
  state: z.enum(["idle", "starting", "running", "failed"]),
  step: z
    .enum(["copy", "packages", "download", "start", "situation"])
    .nullable(),
  url: z.string().nullable(),
  // For a phone app that runs; none for any other product.
  phone: tryPhoneSchema.nullable(),
  // That app on this computer's simulator; none when none can open it.
  simulator: simulatorSchema.nullable().optional(),
  commit: z.string().nullable(),
  problem: z.string().nullable(),
  halt: haltSchema.nullable(),
  note: z.string().nullable(),
  until: z.string().nullable(),
});
export type TryItView = z.infer<typeof tryItViewSchema>;

// Whether this Kobble is a copy a card is being tried in.
export const tryingSchema = z.object({
  trying: z.object({ card: z.number(), commit: z.string() }).nullable(),
});
