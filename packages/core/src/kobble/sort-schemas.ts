// What Sieve, the sorter, keeps of its going through the signals
// (signals/.sorting.json, kept by sorting.ts): its things and what became
// of each.

import { z } from "zod";

import { tryOutSchema } from "./try-out.ts";

const text = z.string().trim().min(1);
const time = z.iso.datetime({ offset: true });

// What Sieve, the sorter, made of the new signals when it went through
// them (sorting.ts keeps it): things that one change answers, each to hand
// off or explore first. (There is no "later": what is not decided waits as it is, or is
// dismissed.)
const SORT_KINDS = ["handoff", "explore"] as const;

// The icons Sieve picks a group's from.
export const GROUP_ICONS = [
  "hammer",
  "shield",
  "layout",
  "cart",
  "truck",
  "card",
  "people",
  "gear",
  "chat",
  "box",
  "search",
  "phone",
] as const;

// What kind of request a thing is: something broken, something wished for,
// or feedback.
const SORT_TYPES = ["bug", "wish", "feedback"] as const;

// What Sieve proposes to do with the things, for the team to confirm with
// Yes or No: nothing changes until they do. Merge this thing with another,
// split it in two, or give it another name.
const proposalSchema = z.strictObject({
  id: text.regex(/^P-\d+$/, "a proposal's id is P- and a number"),
  act: z.enum(["merge", "split", "rename"]),
  // Merge: the thing to join it with (a group id). Split: the signals that
  // would leave it for a thing of their own. Rename: the new title.
  with: text.nullable(),
  signals: z.array(text),
  title: text.nullable(),
  // One plain line: why Sieve proposes it.
  why: text,
});

const written = z.strictObject({
  title: text,
  body: text,
  group: text.nullable(),
});

// The thing's ticket on the team's board: its issue (none while it waits to
// be written), what Sieve wrote there last, and whether a person changed it
// since (then Sieve writes it no more). `borrowed`: somebody else's issue,
// which is only given its group.
const ticketSchema = z.strictObject({
  number: z.number().int().positive().nullable(),
  url: text.nullable(),
  borrowed: z.boolean(),
  // What a person changed that the issue does not have yet (issue-words.ts).
  edited: z.array(z.enum(["title", "text"])).optional(),
  wrote: written.nullable(),
  theirs: z.boolean(),
});

// Not strict: a thing kept by an earlier version also held Bolt's plan,
// which is left out (Bolt plans when it builds).
export const sortGroupSchema = z.object({
  // G-1, G-2 … in the order to take them on: the first first.
  id: text.regex(/^G-\d+$/, "a group's id is G- and a number"),
  // What the signals share, as a short claim in plain words.
  title: text,
  // One plain line: why it is clear (hand off), the open question to decide
  // (explore first).
  why: text,
  // None: a ticket another computer wrote, whose signals are over there.
  signals: z.array(text),
  // A thing kept for later by an earlier version is a question to explore.
  kind: z
    .enum([...SORT_KINDS, "later"])
    .transform((kind) => (kind === "later" ? "explore" : kind)),
  // The topic it sits in: only a name. None is "Not sorted yet", which is
  // where a thing from before topics reads.
  topic: text.nullable().default(null),
  // Sieve's short description of it, and its longer one (free text), both
  // written from its signals and written again when it gets new ones. An
  // empty one reads as the thing's `why`.
  about: z.string().trim().default(""),
  detail: z.string().trim().default(""),
  // What kind of request it is, and the part of the product it is about.
  // Only a bug is handed off: the type decides the kind.
  type: z.enum(SORT_TYPES).default("feedback"),
  area: text.nullable().default(null),
  // What Sieve proposes for it, waiting for Yes or No.
  proposals: z.array(proposalSchema).default([]),
  // Heard again: the team dismissed this before, and when; how many
  // people said it since.
  again: z
    .strictObject({ dismissed: time, people: z.number().int().positive() })
    .nullable()
    .default(null),
  // The open card on the board it is the same as: its signals are added
  // there instead of a new card.
  card: z.number().int().positive().nullable(),
  // The open exploration it is about (explore first).
  exploration: text.nullable(),
  // A person moved it to its kind (with the menu).
  moved: z.boolean(),
  // The signals Sieve added to it the last time it went through new ones,
  // after the first time: the page marks them new.
  fresh: z.array(text).default([]),
  // What Sieve found when it tried the bug out (try-out.ts); none before.
  tryOut: tryOutSchema.nullable().default(null),
  // The way out Sieve gave it: clear (it breaks something agreed, written
  // at `agreed`), easy (one obvious answer) or open (two or more).
  way: z.enum(["clear", "easy", "open"]).optional(),
  agreed: text.optional(),
  // Why Sieve suggests it for Next, while it is there.
  nextWhy: text.optional(),
  // Recurring: the finished cards that fixed it before (recurring.ts).
  recurs: z.array(z.number().int().positive()).optional(),
  // It went to the factory by itself and was taken back: not again.
  takenBack: z.boolean().optional(),
  // Its title and text before Sieve last rewrote them.
  before: z.strictObject({ title: text, detail: z.string() }).optional(),
  // Its ticket on the board; none: it stays on this computer (a thing from
  // before tickets, until the team puts it there).
  ticket: ticketSchema.optional(),
});

// What a person did with a thing, as the Done line says it: a card made
// (#N), signals added to a card (#N), issues moved into a card (#N), an
// exploration (X-n), or dismissed.
const sortDoneSchema = z.strictObject({
  did: z.enum(["card", "added", "moved", "exploration", "dismissed"]),
  id: text.nullable(),
  title: text,
  // When it was done; none in an entry from before it was kept.
  at: time.optional(),
  // It went by itself: where what it breaks was agreed. It can be taken back.
  auto: text.optional(),
  // A dismissed one, or one that went by itself, as it was, so it can come
  // back.
  group: sortGroupSchema.optional(),
});

export const sortingSchema = z.strictObject({
  // When Sieve last went through them; none before the first time.
  at: time.nullable(),
  // The signals it looked at then: a new signal not among them is not
  // gone through yet.
  sorted: z.array(text),
  groups: z.array(sortGroupSchema),
  done: z.array(sortDoneSchema),
  // The tickets the team plans next, in order (ids).
  next: z.array(text).optional(),
  // The icon of each group, by its name, from a fixed set (GROUP_ICONS).
  icons: z.record(z.string(), text).optional(),
  // Where each signal of the last round went, for "What went where": onto a
  // new ticket, onto one that was there, or put away (no ticket).
  last: z
    .array(
      z.strictObject({
        signal: text,
        how: z.enum(["new", "added", "away"]),
        title: z.string(),
        ticket: text.nullable(),
      }),
    )
    .optional(),
  // Tickets joined into another: their issues wait to be closed on the board
  // with "Moved into #N".
  closing: z
    .array(z.strictObject({ number: z.number().int().positive(), into: text }))
    .optional(),
});
export type Sorting = z.infer<typeof sortingSchema>;
