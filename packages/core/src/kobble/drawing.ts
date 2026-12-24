// A drawing on an exploration's board: HTML or SVG drawn freely (the html
// form). The older forms (a storyboard, a timeline, rules, a message, a
// screen, before and after, the data kept, a play-through) still render on
// boards that have them; each holds only a few short words. A then left
// empty in rules is a case nobody decided yet.

import { z } from "zod";

const line = z.string().trim().min(1).max(200);
const short = z.string().trim().min(1).max(120);

// A piece of a UI sketch, top to bottom: a header bar (text, an action in
// meta), tabs (items, the active one), a search field, a heading, text, a
// card (text, meta under it), an item of a list (text, meta, a badge in
// label), a list (items), a row of cells (items), a figure (label, text),
// a banner (tone), a picture (text says what), an input (label, text as
// placeholder), a field, a checkbox, a switch, a button (tone primary or
// secondary), a badge, a line, the bottom navigation (items, the active
// one).
export const SCREEN_PARTS = [
  "header",
  "tabs",
  "search",
  "heading",
  "text",
  "card",
  "item",
  "list",
  "row",
  "stat",
  "banner",
  "image",
  "input",
  "field",
  "checkbox",
  "toggle",
  "button",
  "badge",
  "divider",
  "nav",
  "open",
] as const;

export const PART_TONES = [
  "primary",
  "secondary",
  "info",
  "warning",
  "success",
  "danger",
] as const;

// A spot still open for the team: its question, in a few words. The board
// marks the spot; the kobold asks the question in the chat's question box.
export const openSchema = z.string().trim().min(1).max(100);

const partSchema = z.strictObject({
  // An open part of the screen (type open): what is still to decide there.
  open: openSchema.optional(),
  // The answers the team can tap right on the part to decide it (an open
  // part's ways, two to four, a few words each); each tap is said to the
  // kobold.
  choices: z.array(z.string().trim().min(1).max(40)).min(2).max(4).optional(),
  // In a few screens (screens), the screen this part takes you to when the
  // team tries the flow, from 0: a button, an item, a card, a tab.
  goes: z.number().int().min(0).max(3).optional(),
  type: z.enum(SCREEN_PARTS),
  text: z.string().trim().max(160).default(""),
  items: z.array(short).max(8).optional(),
  label: z.string().trim().max(60).optional(),
  meta: z.string().trim().max(80).optional(),
  tone: z.enum(PART_TONES).optional(),
  // The active tab or navigation item, from 0.
  active: z.number().int().min(0).max(7).optional(),
  checked: z.boolean().optional(),
});

// One screen: its name, on a phone (the default) or a computer.
const screenFields = {
  screen: short,
  device: z.enum(["phone", "desktop"]).optional(),
  parts: z.array(partSchema).min(1).max(16),
};

// The pictograms a storyboard panel or a timeline point is drawn with: who,
// where or with what, what happens.
export const SCENE_ICONS = [
  "person",
  "people",
  "staff",
  "phone",
  "laptop",
  "shop",
  "home",
  "mail",
  "message",
  "bell",
  "clock",
  "calendar",
  "card",
  "cart",
  "box",
  "truck",
  "check",
  "warning",
  "search",
  "document",
  "chart",
  "lock",
] as const;

const scene = z.array(z.enum(SCENE_ICONS)).min(1).max(3).optional();

// The most HTML (or SVG) a drawing may hold: room for any words and inline
// icons, a bound only on what the board keeps and its frame draws.
export const HTML_DRAWING_MAX = 60000;

// The product's own look, as CSS variables, kept with a drawing in HTML so its
// frame shows it as the product looks: a few short values, nothing that could
// load or close a style.
export const LOOK_TOKENS_MOST = 30;
const lookName = z.string().regex(/^--[a-z0-9-]{1,40}$/);
const lookValue = z
  .string()
  .max(80)
  .regex(/^[^;{}<>"'\\\n]*$/)
  .refine((value) => !/url\(|@import/i.test(value));

// Whether a token of the product's look fits what a drawing may keep: the
// one rule the board holds a drawing to, for whoever reads a product's theme.
export function fitsLookToken(name: string, value: string): boolean {
  return lookName.safeParse(name).success && lookValue.safeParse(value).success;
}

// A token's value as a drawing may keep it, or null when it cannot. Quote
// marks are taken off (`"Inter Variable", sans-serif` is the same font
// without them); what still does not fit the rule is left out.
export function drawableLookValue(name: string, value: string): string | null {
  const plain = value.replaceAll(/["']/g, "").trim();
  return plain && fitsLookToken(name, plain) ? plain : null;
}

// The tokens that fit a drawing, each as `drawableLookValue` makes it: the
// one gate every reader of a product's look, and the drawing itself, go
// through, so nothing the board refuses can reach a drawing's tokens.
export function drawableLook(
  tokens: Record<string, string>,
): Record<string, string> {
  const look: Record<string, string> = {};
  for (const [name, value] of Object.entries(tokens)) {
    const plain = drawableLookValue(name, value);
    if (plain !== null) look[name] = plain;
  }
  return look;
}

export const DRAWING_FORMS = [
  "html",
  "storyboard",
  "timeline",
  "rules",
  "message",
  "screen",
  "screens",
  "before-after",
  "data",
  "play",
] as const;

// How long what an interactive sketch sends may be.
export const SENT_WORDS_MAX = 300;
export const SENT_STATE_MAX = 4000;

export const drawingSchema = z.discriminatedUnion("form", [
  // A drawing in HTML or SVG, drawn freely: shown in a sandboxed frame with
  // the product's design tokens. A spot still open carries data-open. The
  // other forms below are the older ones, still readable on a board; new
  // drawings are this one, or a Mermaid diagram.
  z.strictObject({
    form: z.literal("html"),
    html: z.string().trim().min(1).max(HTML_DRAWING_MAX),
    // It has controls of its own, which run scripts apart from everything.
    interactive: z.literal(true).optional(),
    // The answer such a sketch holds before it is touched, in words.
    starts: z.string().trim().min(1).max(SENT_WORDS_MAX).optional(),
    tokens: z.record(lookName, lookValue).optional(),
    // Doodle's own words about it, shown below it, never inside the screen.
    note: z.string().trim().min(1).max(300).optional(),
  }),
  // How it fits into someone's day: a few moments, in order.
  z.strictObject({
    form: z.literal("storyboard"),
    panels: z
      .array(
        z.strictObject({
          when: short,
          text: line,
          scene,
          open: openSchema.optional(),
        }),
      )
      .min(2)
      .max(6),
  }),
  // When things happen, how often, when it stops.
  z.strictObject({
    form: z.literal("timeline"),
    points: z
      .array(
        z.strictObject({
          at: short,
          text: line,
          stressed: z.boolean().optional(),
          icon: z.enum(SCENE_ICONS).optional(),
          open: openSchema.optional(),
        }),
      )
      .min(2)
      .max(8),
  }),
  // What happens in which case; an empty then is still open.
  z.strictObject({
    form: z.literal("rules"),
    rows: z
      .array(
        z.strictObject({
          when: line,
          then: z.string().trim().max(200),
          open: openSchema.optional(),
        }),
      )
      .min(1)
      .max(10),
  }),
  // The words someone else reads: an email, a text, a notice.
  z.strictObject({
    form: z.literal("message"),
    channel: short,
    to: short,
    subject: z.string().trim().max(120).optional(),
    body: z.string().trim().min(1).max(800),
    from: z.string().trim().max(120).optional(),
  }),
  // Where it sits and what is on a screen.
  z.strictObject({
    form: z.literal("screen"),
    ...screenFields,
  }),
  // A few screens in a row, each with what takes you to the next.
  z.strictObject({
    form: z.literal("screens"),
    screens: z
      .array(z.strictObject({ ...screenFields, then: short.optional() }))
      .min(2)
      .max(4),
  }),
  // What changes for the person.
  z.strictObject({
    form: z.literal("before-after"),
    before: z.array(line).min(1).max(6),
    after: z.array(line).min(1).max(6),
  }),
  // What the app has to keep, the new in its own colour.
  z.strictObject({
    form: z.literal("data"),
    things: z
      .array(
        z.strictObject({
          name: short,
          fields: z
            .array(z.strictObject({ name: short, new: z.boolean().optional() }))
            .min(1)
            .max(10),
        }),
      )
      .min(1)
      .max(5),
  }),
  // The kobold plays the app in a few steps, the team clicks through.
  z.strictObject({
    form: z.literal("play"),
    steps: z
      .array(
        z.strictObject({
          scene: short,
          says: z.string().trim().min(1).max(300),
          choices: z.array(short).max(3),
        }),
      )
      .min(2)
      .max(6),
  }),
]);

export type Drawing = z.infer<typeof drawingSchema>;

export const DRAWING_REACTIONS = ["yes", "change", "no"] as const;
export type DrawingReaction = (typeof DRAWING_REACTIONS)[number];

// A drawing on the board, beside the fields every thing has and its title
// (schemas.ts): its form, the team's answer, and its place among a few ways.
export const drawingThingFields = {
  kind: z.literal("drawing"),
  // Older drawings said whether their figures were made up; no longer shown.
  madeUp: z.boolean().optional(),
  drawing: drawingSchema,
  reaction: z.enum(DRAWING_REACTIONS).optional(),
  // Its question was settled by the team's own words in the chat.
  ownWords: z.literal(true).optional(),
  // The answer sent from an interactive sketch: its words, the state the
  // sketch keeps, and a picture of it as it was then.
  sent: z
    .strictObject({
      words: z.string().min(1).max(SENT_WORDS_MAX),
      state: z.string().max(SENT_STATE_MAX),
      html: z.string().max(HTML_DRAWING_MAX).optional(),
    })
    .optional(),
  // One of a few ways side by side (A to D), picked on the board; once one
  // is picked, the others are removed. `aside` is from older boards, which
  // folded them away: the board no longer draws such a way.
  way: z.enum(["A", "B", "C", "D"]).optional(),
  // A way that differs in how it is built (a pipeline, a data model), not in
  // what a person sees: its set of ways is picked apart from the product ways.
  technical: z.boolean().optional(),
  aside: z.boolean().optional(),
  // Lines under a drawing, from older boards: no longer written or shown
  // (Doodle's words below a sketch are its `note`).
  caption: z.array(z.string()).optional(),
};
