// A prototype's own fields on the board, beside the ones every thing has
// (schemas.ts): its variants and the one shown, its data states, where it
// opens, whether it is being made, what was asked of it, and its history.
//
// The history is every version of the prototype, oldest first: each time
// Doodle made or changed it (a commit on its branch), each time the team
// went back to an earlier version (a new commit with that version's code),
// and each variant chosen over the others (a note, no commit). A version
// keeps what the board said of the prototype then (its name, variants,
// page and states), so going back to it brings those back too, and the
// version it was made on: the one before it, or an earlier one the team
// chose to explore from (the board draws an arrow from it).

import { z } from "zod";

import { optionKey } from "./plan.ts";
import { SCREENS } from "../products/screens.ts";

const text = z.string().trim().min(1);
const time = z.iso.datetime({ offset: true });

export const optionSchema = z.strictObject({
  key: optionKey,
  name: text,
  difference: z.string(),
  // What the Expert adds before it is picked: a consequence nobody named,
  // a claim that does not hold, in one or two short sentences.
  expert: z.string().max(220).optional(),
});

// Where it opens: a path ("/fuel/planner") or a page of the app ("#build").
const opens = z
  .string()
  .regex(/^[/#?][^\s]*$/, "a page of the app: /path or #page");
const states = z.array(z.string().min(1).max(30)).max(8);

// The pictures a state's name may carry in what is shown: one is picked when
// the address is named; without one, a neutral picture.
export const ADDRESS_ICONS = [
  "day",
  "first",
  "busy",
  "empty",
  "problem",
  "late",
  "person",
  "many",
] as const;

// A state of the feature, as the team sees it: a moment in using it that
// looks or behaves differently, and the address in the running prototype
// that opens exactly that moment (a path, or a page of the app, with what it
// needs after `?`). Picking one only opens the address.
const momentSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  opens,
  // Its picture in what is shown, and one line on what is in it.
  icon: z.enum(ADDRESS_ICONS).optional(),
  about: z.string().trim().min(1).max(80).optional(),
  // The screen the plan names that this moment shows.
  screen: z.string().trim().min(1).max(60).optional(),
  // The made-up data (a situation's key) the moment opens with: picking the
  // moment brings it back when another data set was picked in between.
  data: z.string().trim().min(1).max(60).optional(),
});
const moments = z.array(momentSchema).max(8);

// A screen the plan names that has no state of its own, and why not: said on
// the prototype, so the team sees it was left out on purpose.
const leftOutSchema = z.strictObject({
  screen: z.string().trim().min(1).max(60),
  why: z.string().trim().min(1).max(200),
});
const leftOut = z.array(leftOutSchema).max(12);

const versionSchema = z.strictObject({
  at: time,
  // made: Doodle built it; changed: Doodle changed it; back: the team went
  // back to an earlier version; chose: a variant chosen over the others.
  kind: z.enum(["made", "changed", "back", "chose"]),
  // Its commit on the prototype's branch (none for a choice).
  commit: z
    .string()
    .regex(/^[0-9a-f]{7,40}$/)
    .optional(),
  // What changed, in a line: what was asked, or what was chosen.
  what: z.string().max(300),
  // Doodle's own line on what it did.
  said: z.string().max(300).optional(),
  // Gone back to: the commit of the version brought back.
  from: z
    .string()
    .regex(/^[0-9a-f]{7,40}$/)
    .optional(),
  // Made on: the commit of the version it started from (none for the
  // first, and before versions kept it: then the one before it).
  on: z
    .string()
    .regex(/^[0-9a-f]{7,40}$/)
    .optional(),
  // A choice: the variant kept, and the ones it was chosen over.
  kept: optionSchema.optional(),
  over: z.array(optionSchema).optional(),
  // What the board said of the prototype at this version.
  name: z.string().optional(),
  difference: z.string().optional(),
  variants: z.array(optionSchema).optional(),
  variant: optionKey.optional(),
  opens: opens.optional(),
  states: states.optional(),
  moments: moments.optional(),
  leftOut: leftOut.optional(),
  // The variants photographed at this version ("" when it had none to
  // switch between), on this computer (kobble/explorations/<id>/looks/).
  pictures: z.array(z.string().max(4)).optional(),
});

export const prototypeFields = {
  // Its variants (a choice's options, and other ways), all made in this
  // one copy; which one shows is chosen outside the app, by the page
  // address (?variant=<key>). Without them, it is one way only.
  variants: z.array(optionSchema).optional(),
  // The variant shown on the board, and the one agreed with it.
  variant: optionKey.optional(),
  // The sets of made-up data the maker named for this feature (the keys of
  // the situations it looks different with), and, from before moments, other
  // states chosen by its address (?state=<name>), as the maker said.
  states: states.optional(),
  // The moments of the feature it can be opened at, one address each.
  moments: moments.optional(),
  // The screens the plan names that no moment shows, each with why not.
  leftOut: leftOut.optional(),
  // Where it opens: the page the change is on, as the maker said.
  opens: opens.optional(),
  // Being made when last saved: when no maker is on it now, the factory
  // closed before it was done.
  making: z.boolean().optional(),
  // The start of the project's prototypes was worked out while this one was
  // made: it carries Doodle's line about it, once.
  startSetUp: z.boolean().optional(),
  // What the team asked to change on it, in order: the handoff says it.
  changes: z.array(z.string()).optional(),
  // The variant the team asked changes on since its variants were made
  // (decision 0065): `only` while every change named that one, and when
  // the last was asked. Kept on its own after a quiet while, the others go.
  workedOn: z
    .strictObject({ variant: optionKey, only: z.boolean(), at: z.string() })
    .optional(),
  // What Doodle was asked while a persona tested it, oldest first: made
  // once the test is done, also after a restart of the factory.
  held: z.array(z.string()).optional(),
  // Its versions, oldest first (above).
  history: z.array(versionSchema).optional(),
  // The screen it is seen on: a phone's when the product it changes is
  // built on a phone kit (decision 0038); a computer's when none is said.
  screen: z.enum(SCREENS).optional(),
  // No longer used: variants are rows of the prototype's lane now
  // (decision 0036). Kept so boards saved with it still load.
  variantPlaces: z
    .record(optionKey, z.strictObject({ x: z.number(), y: z.number() }))
    .optional(),
  // Explore from here: the commit of an earlier version the next change
  // starts from, instead of the current one; gone once that change starts.
  startsFrom: z
    .string()
    .regex(/^[0-9a-f]{7,40}$/)
    .optional(),
};

// A prototype's branch: proto/X-<n>-<key>, the key in small letters, with
// -2, -3 … when an earlier exploration of the same number left that name
// (own-branch.ts in the explorations extension picks the first free one).
export const PROTOTYPE_BRANCH = /^proto\/X-\d+-[a-z]+\d*(?:-\d+)?$/;

// A prototype is named after its option; a second choice's option of the
// same letter gets a number (A2).
export const prototypeKey = z
  .string()
  .regex(/^[A-Z]\d*$/, "a prototype is its option's letter, maybe a number");
export const appBranch = z
  .string()
  .regex(
    PROTOTYPE_BRANCH,
    "a prototype's branch is proto/X-<n>-<key>, or proto/X-<n>-<key>-<number> when that name was taken",
  );
// The copy of the code a card runs: its branch, and what was made in it
// (prototype-fields.ts). Its states are addresses in the running app, each
// with a plain name (`moments`); there are no lanes and no variants.
export const appFields = {
  key: prototypeKey.optional(),
  branch: appBranch.optional(),
  tests: z.array(text).optional(),
  said: z.string().optional(),
  opens: prototypeFields.opens,
  moments: prototypeFields.moments,
  making: prototypeFields.making,
  startSetUp: prototypeFields.startSetUp,
  changes: prototypeFields.changes,
  held: prototypeFields.held,
  history: prototypeFields.history,
  screen: prototypeFields.screen,
};
