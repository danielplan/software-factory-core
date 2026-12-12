// Kobble's records as files: the signals that came in from the live app, the
// explorations they lead to, and the personas they come from. Each record is
// one file in the product's repository (store.ts), shared through git.

import { z } from "zod";

import { DRAWING_REACTIONS, drawingSchema } from "./drawing.ts";
import { expertLabelSchema } from "./expert-label.ts";
import { PERSONA_COLORS, PERSONA_HATS } from "./face.ts";
import {
  choicePlanFields,
  estimateSchema,
  handOffPartSchema,
  optionKey,
} from "./plan.ts";
import { optionSchema, prototypeFields } from "./prototype-fields.ts";
import { reproSchema } from "./repro.ts";

// An id that is also a file or folder name: letters, digits and dashes.
export const fileId = z
  .string()
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9-]*$/,
    "only letters, digits and dashes, starting with a letter or digit",
  );
export const text = z.string().trim().min(1);
export const time = z.iso.datetime({ offset: true });

// From the live app: bug, request or feedback. From a test (a persona
// living a few days in the app before launch): bug, idea or question (an
// open question).
export const SIGNAL_TYPES = [
  "bug",
  "request",
  "feedback",
  "idea",
  "question",
] as const;
// Where a signal came from: the app's own "Report a bug" and "Suggest
// something" (app), how people use it, such as the assistant hitting
// something it cannot do (usage), machine errors and failed automations
// (errors), a persona test (test), or a post on the public feedback board
// (feedback).
export const SIGNAL_SOURCES = [
  "app",
  "usage",
  "errors",
  "test",
  "feedback",
] as const;
export const SIGNAL_STATUSES = [
  "new",
  "explored",
  "fixed",
  "dismissed",
] as const;

// Work that already exists for what a signal says, as the check found it:
// an exploration, or work in the factory.
const alreadySchema = z.strictObject({
  kind: z.enum(["exploration", "work"]),
  id: text,
  title: text,
});

const stepOfSchema = z.strictObject({
  test: fileId,
  number: z.number().int().positive(),
  did: text,
});

export const kobbleSignalSchema = z.strictObject({
  id: fileId.regex(/^S-\d{4,}$/, "a signal's id is S- and four digits"),
  type: z.enum(SIGNAL_TYPES),
  source: z.enum(SIGNAL_SOURCES),
  // The live event it came from, so the same event never comes in twice;
  // none for a persona test.
  sourceId: text.nullable(),
  // The anonymous customer id, when known.
  customer: text.nullable(),
  persona: fileId.nullable(),
  at: time,
  text,
  status: z.enum(SIGNAL_STATUSES),
  // Where it happened, for a signal from a test: the test, the moment's
  // number (from 1, over all its days) and what the persona did there.
  step: stepOfSchema.optional(),
  // How the test came to it, for a bug from a test (repro.ts).
  repro: reproSchema.optional(),
  // The exploration or factory item it went to.
  to: text.nullable(),
  already: alreadySchema.nullable(),
  // Why the kobold matched the persona (a signal from the feedback board).
  why: text.optional(),
});

// later: agreed and its spec written, but the builder would need longer
// than the team wants to wait for now; it is sent to the builder when the
// team says so (Build now), or explored further.
export const EXPLORATION_STATUSES = [
  "waiting",
  "exploring",
  "later",
  "handed-off",
  "dropped",
] as const;

// What an exploration heard: its own copy of each signal's words, so the
// exploration reads the same on a teammate's computer, where the signal
// files are not (they stay on the computer that read the live app).
const heardSchema = z.strictObject({
  id: fileId,
  type: z.enum(SIGNAL_TYPES),
  source: z.enum(SIGNAL_SOURCES),
  persona: fileId.nullable(),
  at: time,
  text,
  // How to reproduce it, for a bug from a test (repro.ts).
  repro: reproSchema.optional(),
});

export const explorationSchema = z.strictObject({
  id: fileId.regex(/^X-\d+$/, "an exploration's id is X- and a number"),
  title: text,
  status: z.enum(EXPLORATION_STATUSES),
  personas: z.array(fileId),
  signals: z.array(fileId),
  heard: z.array(heardSchema),
  // The team's idea in their own words: a title's worth and at most a line.
  idea: z.string(),
  created: time,
  // The GitHub issue it was handed off as.
  work: z.number().int().positive().nullable(),
  // The board's issue it started from (an idea in the board's Backlog);
  // handing off fills in that issue instead of making a new one.
  issue: z.number().int().positive().nullable().optional(),
  // The cards a hand-off made or filled in, in order (one for a hand-off
  // as one card, each part's for a split), kept as each is made, so a
  // retry carries on with them (hand-off-cards.ts). Set on an exploration
  // not handed off yet, a hand-off did not finish.
  partCards: z.array(z.number().int().positive()).optional(),
  // Kept for later (status "later"): the spec written at hand-off, its
  // estimate, what was agreed on the board then, and since when it waits;
  // and, only when the team asked to split it, the smaller parts, each a
  // card that waits for the one before (Split it).
  later: z
    .strictObject({
      spec: z.string().min(1),
      estimate: estimateSchema,
      agreed: z.string(),
      since: time,
      parts: z.array(handOffPartSchema).optional(),
    })
    .optional(),
});

// A prototype's branch: proto/X-<n>-<key>, the key in small letters, with
// -2, -3 … when an earlier exploration of the same number left that name
// (own-branch.ts in the explorations extension picks the first free one).
export const PROTOTYPE_BRANCH = /^proto\/X-\d+-[a-z]+\d*(?:-\d+)?$/;

// The canvas of an exploration (board.json beside it): things joined by
// arrows, laid out left to right along them. Kinds of things: the idea
// (the team's own words, from the exploration itself) and what we heard (its signals), notes, a
// choice (a question and its options, one of which may be chosen), a
// prototype of an option, a diagram (Mermaid, in plain words) and what a
// person puts on it themselves: a picture, any other file, a link (with its
// preview), a
// sketch (a drawing card) and the marks drawn on a card (a sketch or any
// other). Only a prototype is agreed (the one to build); a place a person
// dragged it to is kept, the others are laid out on the page, by group. What a person put there, the
// kobold may move, never change or remove.
// A prototype is named after its option; a second choice's option of the
// same letter gets a number (A2).
const prototypeKey = z
  .string()
  .regex(/^[A-Z]\d*$/, "a prototype is its option's letter, maybe a number");
// A picture's file, in the exploration's pictures/ folder.
const pictureFile = z.string().regex(/^[\w-]+\.(png|jpe?g|gif|webp)$/);
// Any other file a person put on the board, in the exploration's files/
// folder: its name keeps the file's own ending (pdf, md, xlsx …).
export const BOARD_FILE_NAME = /^[\w-]+(\.[a-z0-9]{1,10})?$/;
const thingId = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, "small letters, digits and dashes");

const common = {
  id: thingId,
  agreed: z.boolean(),
  place: z.strictObject({ x: z.number(), y: z.number() }).nullable(),
  // Who put it there: the kobold, a person, or the Expert (Do it).
  by: z.enum(["kobold", "person", "expert"]),
  expert: expertLabelSchema.optional(),
  // What a person put there, once the kobold has acted on it.
  taken: z.boolean().optional(),
  // The topic it sits under on the board, a few words the kobold chose
  // ("Sending the reminder"): things of one group are drawn together.
  group: text.max(40).optional(),
};

// A point a choice's options are compared on (what it costs, how much work
// it is, where the data lives): a row of the choice's table, with each
// option's cell by its letter.
const pointSchema = z.strictObject({
  label: text,
  cells: z.record(optionKey, z.string()),
});

export const thingSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...common, kind: z.literal("idea") }),
  z.strictObject({ ...common, kind: z.literal("heard") }),
  z.strictObject({ ...common, kind: z.literal("note"), text }),
  z.strictObject({
    ...common,
    kind: z.literal("choice"),
    title: text,
    options: z.array(optionSchema),
    // The trade-offs, side by side: a row per point, a cell per option.
    points: z.array(pointSchema).max(6).optional(),
    chosen: optionKey.nullable(),
    // The option the kobold recommends, when it does.
    recommended: optionKey.optional(),
    ...choicePlanFields,
  }),
  z.strictObject({
    ...common,
    kind: z.literal("prototype"),
    key: prototypeKey,
    name: text,
    difference: z.string(),
    branch: z
      .string()
      .regex(
        PROTOTYPE_BRANCH,
        "a prototype's branch is proto/X-<n>-<key>, or proto/X-<n>-<key>-<number> when that name was taken",
      ),
    // Its persona tests, the last one last.
    tests: z.array(fileId),
    // The kobold's last words when it made it: what it changed, and every
    // library it added or piece it copied, so the build checks them.
    said: z.string().optional(),
    // Its variants, states, page, history … (prototype-fields.ts).
    ...prototypeFields,
  }),
  z.strictObject({
    ...common,
    kind: z.literal("diagram"),
    title: text,
    diagram: text,
  }),
  // A concept the team may not know (a hash, an API key, a sign-in with
  // Google), put on the board the first time it comes up: what it does and
  // why it matters here, in a few plain lines, not how it works inside.
  z.strictObject({
    ...common,
    kind: z.literal("concept"),
    title: text,
    what: text,
    here: text,
  }),
  // A quick drawing of the open question, drawn by the kobold in one of a
  // few forms (drawing.ts): a storyboard, a timeline, rules, a message, a
  // screen, before and after, the data kept, a play-through. Made-up names
  // and figures are marked. The team answers it with Yes, Change or No.
  z.strictObject({
    ...common,
    kind: z.literal("drawing"),
    title: text,
    // Older drawings said whether their figures were made up; no longer shown.
    madeUp: z.boolean().optional(),
    drawing: drawingSchema,
    reaction: z.enum(DRAWING_REACTIONS).optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("picture"),
    title: text,
    image: pictureFile,
  }),
  // Any other file a person put there (a PDF, a text, a spreadsheet, a
  // recording …): its own name, its type and size, and its file.
  z.strictObject({
    ...common,
    kind: z.literal("file"),
    title: text,
    file: z.string().regex(BOARD_FILE_NAME),
    type: z.string().max(200),
    size: z.number().int().nonnegative(),
  }),
  // A web address a person or the kobold put there, with what its page
  // shares: the title, the site's name and the preview picture and small
  // icon (none when the page shares none, or could not be read).
  z.strictObject({
    ...common,
    kind: z.literal("link"),
    url: z.url({ protocol: /^https?$/ }),
    title: text,
    site: text,
    preview: pictureFile.optional(),
    icon: pictureFile.optional(),
    // A photo of the page as it looks on a computer, once one was taken.
    page: pictureFile.optional(),
    // Whether the page lets itself be shown in a frame on the card, once
    // asked: most big sites do not.
    framed: z.boolean().optional(),
    // What to look at there, in a line: the kobold says it when it adds one.
    lookFor: text.max(200).optional(),
  }),
  // A card a person draws on. Its drawings are the marks on it; its image is
  // the card as last drawn, for the kobold to see.
  z.strictObject({
    ...common,
    kind: z.literal("sketch"),
    image: pictureFile.optional(),
  }),
  // A pen stroke on a card, its points from the card's corner. Its image is
  // the card's marks as last drawn, for the kobold to see.
  z.strictObject({
    ...common,
    kind: z.literal("mark"),
    on: thingId,
    points: z
      .array(z.tuple([z.number(), z.number()]))
      .min(1)
      .max(1500),
    image: pictureFile.optional(),
  }),
]);

export const linkSchema = z.strictObject({
  id: thingId,
  from: thingId,
  to: thingId,
  label: z.string(),
});

export const boardSchema = z.strictObject({
  things: z.array(thingSchema),
  links: z.array(linkSchema),
});

export const PERSONA_ORIGINS = ["developer", "usage"] as const;

// A made-up person who stands for some of the app's customers.
export const kobblePersonaSchema = z.strictObject({
  id: fileId.regex(/^[a-z0-9-]+$/, "a persona's id is in small letters"),
  name: text,
  place: z.string(),
  about: z.string(),
  // Added by a person on the team, or found in how the app is used.
  origin: z.enum(PERSONA_ORIGINS),
  // The anonymous customer ids it stands for.
  customers: z.array(text),
  // The made-up world's situation it lives in (kobble/situations.ts): its
  // tests and its prototypes start the world from there.
  situation: fileId.optional(),
  // Its kobold's hat and colour; worked out from the id when not given
  // (face.ts).
  face: z
    .strictObject({
      hat: z.enum(PERSONA_HATS),
      color: z.enum(PERSONA_COLORS),
    })
    .optional(),
});

export type KobbleSignal = z.infer<typeof kobbleSignalSchema>;
export type Exploration = z.infer<typeof explorationSchema>;
export type Heard = z.infer<typeof heardSchema>;
export type KobblePersona = z.infer<typeof kobblePersonaSchema>;
export type Already = z.infer<typeof alreadySchema>;
export type SignalStep = z.infer<typeof stepOfSchema>;
export type Board = z.infer<typeof boardSchema>;
export type Thing = z.infer<typeof thingSchema>;
export type BoardLink = z.infer<typeof linkSchema>;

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
// (#N), signals added to a card (#N), an exploration (X-n), or dismissed.
const sortDoneSchema = z.strictObject({
  did: z.enum(["card", "added", "exploration", "dismissed"]),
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
