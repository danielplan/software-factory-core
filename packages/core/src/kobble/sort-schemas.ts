// What Sieve, the sorter, keeps of its going through the signals
// (signals/.sorting.json, kept by sorting.ts): its things and what became
// of each.

import { z } from "zod";

const text = z.string().trim().min(1);
const time = z.iso.datetime({ offset: true });

// What Sieve, the sorter, made of the new signals when it went through
// them (sorting.ts keeps it): things that one change answers, each to hand
// off, explore first or keep for later; a hand-off with Bolt's plan for it,
// made before it is shown.
const SORT_KINDS = ["handoff", "explore", "later"] as const;

// Bolt's plan for a thing to hand off: what happens, the likely cause, what
// it would change, how we will know, and the card's title.
const sortPlanSchema = z.strictObject({
  title: text,
  happens: text,
  cause: text,
  change: z.array(text).min(1),
  check: text,
});

export const sortGroupSchema = z.strictObject({
  // G-1, G-2 … in the order to take them on: the first first.
  id: text.regex(/^G-\d+$/, "a group's id is G- and a number"),
  // What the signals share, as a short claim in plain words.
  title: text,
  // One plain line: why it is clear (hand off), the open question to decide
  // (explore first), or why it can wait (later).
  why: text,
  signals: z.array(text).min(1),
  kind: z.enum(SORT_KINDS),
  // The open card on the board it is the same as: its signals are added
  // there instead of a new card.
  card: z.number().int().positive().nullable(),
  // The open exploration it is about (explore first).
  exploration: text.nullable(),
  // Bolt's plan, once made (hand off, without a card to add to).
  plan: sortPlanSchema.nullable(),
  // A person moved it to its kind (with the menu).
  moved: z.boolean(),
  // The signals Sieve added to it the last time it went through new ones,
  // after the first time: the page marks them new.
  fresh: z.array(text).default([]),
});

// What a person did with a thing, as the Done line says it: a card made
// (#N), signals added to a card (#N), issues moved into a card (#N), an
// exploration (X-n), or dismissed.
const sortDoneSchema = z.strictObject({
  did: z.enum(["card", "added", "moved", "exploration", "dismissed"]),
  id: text.nullable(),
  title: text,
});

export const sortingSchema = z.strictObject({
  // When Sieve last went through them; none before the first time.
  at: time.nullable(),
  // The signals it looked at then: a new signal not among them is not
  // gone through yet.
  sorted: z.array(text),
  groups: z.array(sortGroupSchema),
  done: z.array(sortDoneSchema),
});
export type Sorting = z.infer<typeof sortingSchema>;
