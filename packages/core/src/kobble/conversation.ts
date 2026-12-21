// The conversation about an exploration, as conversation.md keeps it: a
// group chat of the team, Doodle (the kobold who talks with them and builds
// the prototypes), and the Expert, who speaks up when it matters. Each
// message after who said it, in bold; a build message of Doodle's (kept as
// "tinker") starts with its job in a comment, the Expert's with its point (or the point it answers),
// Doodle's with its quick question when it asked one.

import { z } from "zod";

import type { Thing } from "./schemas.ts";

// What a build of Doodle's is on: making or changing one prototype, since when, how it
// went and how long it took, and the changes asked meanwhile that come
// next, in order.
export const tinkerJobSchema = z.object({
  id: z.string(),
  prototype: z.string(),
  act: z.enum(["make", "change"]),
  state: z.enum(["working", "done", "down", "failed"]),
  since: z.string(),
  seconds: z.number().optional(),
  next: z.array(z.string()).optional(),
});

// "down": made, but it does not start.
export type TinkerJob = z.infer<typeof tinkerJobSchema>;

// What a point of the Expert's is about: whether the concept holds
// together, how the screens read and work, or what is costly or risky
// later. Each point is tagged, so the Expert can be split later.
export const EXPERT_AREAS = ["product", "screens", "tech"] as const;
export type ExpertArea = (typeof EXPERT_AREAS)[number];

// What a small thing on a prototype's screen is, to the eye: words cut off,
// too little contrast, too small, out of line, crowded, on top of each
// other, tappable without looking it (or the other way round), or else. The prototype's card shows it with its own picture.
export const SMALL_LOOKS = [
  "cut",
  "contrast",
  "size",
  "align",
  "spacing",
  "overlap",
  "tap",
  "other",
] as const;

const smallerSchema = z.object({
  area: z.enum(EXPERT_AREAS),
  what: z.string(),
  todo: z.string(),
  look: z.enum(SMALL_LOOKS).optional(),
});

// The rule a point rests on, from the Expert's rulebooks (published
// sources): its id, name, its words, and where it comes from. Kept with
// the point, so the point still says what it was based on when the
// rulebook changes.
export const expertRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  says: z.string(),
  link: z.string().optional(),
});
export type ExpertRule = z.infer<typeof expertRuleSchema>;

// What the Expert did on the board for a point, one entry per tool it used:
// what (an act on a kind of thing, with its name), whether it is done, and,
// for a thing it changed or took off, the thing as it was, so Undo can put
// it back; `decided` once the team kept or undid it from its label.
export const EXPERT_ACTS = [
  "add",
  "change",
  "remove",
  "link",
  "unlink",
  "prototype",
] as const;
export const expertWorkSchema = z.object({
  act: z.enum(EXPERT_ACTS),
  // The kind of thing (note, diagram, choice, prototype) and its short name.
  kind: z.string().optional(),
  name: z.string(),
  thing: z.string().optional(),
  done: z.boolean(),
  // A change for Doodle to build that it could not make (done, but not made).
  failed: z.boolean().optional(),
  // A type only: the board's things are checked where the board is read
  // (importing their schema here would make the records import each other
  // in a circle).
  before: z
    .custom<Thing>((one) => typeof one === "object" && one !== null)
    .optional(),
  decided: z.enum(["kept", "undone"]).optional(),
});
export type ExpertWork = z.infer<typeof expertWorkSchema>;

// A small picture of the result, for a visual change: a diagram (Mermaid),
// drawn with the board's own renderer.
export const expertPreviewSchema = z.object({
  title: z.string(),
  diagram: z.string(),
});
export type ExpertPreview = z.infer<typeof expertPreviewSchema>;

// The Expert's one point in a message (what could happen is the message's
// words): what to do (`change`, one sentence: what it would change on the
// board, said "I'd …"), why, the rule it rests on, what happens as a
// concrete example in a few steps, where it came from exactly, the thing on
// the board and the prototype it is about, a preview of the result when the
// change is visual, and what the team did with it: Do it (the Expert works,
// its steps in `work`, then it is done, or undone once all of it is undone),
// Leave it (kept, with why). A point with no `change` is a remark: the team
// can only leave it or ask why. "fix" is how points before Do it said they
// were handed on.
export const expertPointSchema = z.object({
  id: z.string(),
  area: z.enum(EXPERT_AREAS),
  todo: z.string(),
  change: z.string().optional(),
  preview: expertPreviewSchema.optional(),
  why: z.string(),
  rule: expertRuleSchema.optional(),
  // What happens, as a concrete example in a few steps.
  steps: z.array(z.string()).optional(),
  // Where it was seen (points before the example steps).
  seen: z.string().optional(),
  source: z.string().optional(),
  on: z.string().optional(),
  prototype: z.string().optional(),
  // What the team asked, when it answers an @Expert question.
  asked: z.string().optional(),
  // Older points kept small things on a prototype's looks, and said when
  // the team tidied them up.
  smaller: z.array(smallerSchema).optional(),
  tidied: z.boolean().optional(),
  state: z.enum(["open", "doing", "done", "kept", "undone", "fix"]),
  reason: z.string().optional(),
  // What it did on the board, as it works.
  work: z.array(expertWorkSchema).optional(),
  // What is being fixed, in a few words, for points before Do it.
  fixing: z.string().max(80).optional(),
});
export type ExpertPoint = z.infer<typeof expertPointSchema>;

// The quiet line the Expert leaves in the chat once it has done a point:
// the point, and the things it changed on the board (Show moves there).
export const expertChangedSchema = z.object({
  point: z.string(),
  things: z.array(z.string()),
});

// The Expert's answer to Why?: a reply quoting its point.
export const expertReplySchema = z.object({
  point: z.string(),
  quote: z.string(),
});

// The Expert's one question about the team's own business, asked before
// Doodle draws (or before hand-off): the message's words are the question,
// this is what it rests on. The team answers it with their next words in
// the chat (or "skip"), which is when it counts as answered.
export const EXPERT_QUESTION_WHEN = ["drawing", "hand-off"] as const;
export const expertQuestionSchema = z.object({
  when: z.enum(EXPERT_QUESTION_WHEN),
  takes: z.string().min(1),
  // The team has spoken since: Doodle may draw.
  answered: z.boolean().optional(),
});

// A quick question of Doodle's under its message, answered in the chat
// with a tap: a few short answers to pick from (`answers`: one, or several
// when `several`; the person's own words always count too), or a statement
// to confirm (`confirm`). Once answered it folds to what was picked, or to
// "in own words" when the person wrote something else instead; it is never
// answered twice. How long an answer or its line is has no limit: the page
// wraps it, and one too long to read must never make the page unreadable.
// The small pictures an answer may have, one plain word each; the chat
// draws its icon beside the answer.
export const ASK_ICONS = [
  "time",
  "date",
  "money",
  "person",
  "people",
  "place",
  "alert",
  "done",
  "list",
  "overview",
  "chart",
  "bell",
  "phone",
  "search",
  "star",
  "home",
  "message",
  "settings",
  "lock",
  "file",
  "fuel",
  "speed",
  "truck",
  "cart",
  "idea",
  "add",
  "none",
] as const;
const askChipSchema = z.object({
  label: z.string().min(1),
  line: z.string().optional(),
  icon: z.enum(ASK_ICONS).optional(),
});
export const askSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string(),
    kind: z.literal("answers"),
    question: z.string().min(1),
    // A short name for what is asked ("Who it's for"), put before the
    // pick in the message it sends.
    about: z.string().optional(),
    chips: z.array(askChipSchema).min(1),
    several: z.boolean().optional(),
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
  z.object({
    id: z.string(),
    kind: z.literal("confirm"),
    statement: z.string().min(1),
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
  // What they'll get, when nothing open matters for the product: two to
  // four lines, with Hand off and Change something. Answered with yes (hand
  // it off) or in their own words.
  z.object({
    id: z.string(),
    kind: z.literal("ready"),
    lines: z.array(z.string().min(1)).min(2).max(4),
    // Only the lines. (Earlier cards also drew journeys, settled points or
    // checks; they are not kept: they stay in the plan.)
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
  // (Older chats) What you'll get, shown before a hand-off (decision 0075): the result
  // in a few lines and the plan's lines that would change it, with
  // Doodle's pick for each; pressed with yes (Looks right) agrees them.
  z.object({
    id: z.string(),
    kind: z.literal("result"),
    result: z.array(z.string().min(1)).min(2).max(4),
    picks: z
      .array(
        z.object({
          id: z.string(),
          title: z.string().min(1),
          why: z.string().optional(),
        }),
      )
      .max(3),
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
]);
type Ask = z.infer<typeof askSchema>;

// Where things stand, under Doodle's message once all has settled (its
// build done, the Expert has looked, nothing open): what is still open, from the
// plan's unchecked points and the Expert's notes left, and what the team
// can do next, in a line after them.
export const wrapSchema = z.object({
  open: z.array(z.string().min(1).max(120)).max(6),
  next: z.string().max(200).optional(),
});

// The pictures the team put in a message of theirs: the names of files in
// the exploration's pictures/ folder.
export const MOST_CHAT_PICTURES = 6;
export const chatPicturesSchema = z
  .array(z.string().regex(/^[\w-]+\.(png|jpg|gif|webp)$/))
  .min(1)
  .max(MOST_CHAT_PICTURES);

// Who said it: the team ("you"), whose message may carry pictures, Doodle
// ("kobold"), whose message may carry a quick question, Doodle's build
// message ("tinker"), which carries its job, or the Expert, whose message carries its point
// or the point it answers.
export type Said = {
  from: "kobold" | "you" | "tinker" | "expert";
  text: string;
  pictures?: z.infer<typeof chatPicturesSchema>;
  job?: TinkerJob;
  point?: ExpertPoint;
  reply?: z.infer<typeof expertReplySchema>;
  question?: z.infer<typeof expertQuestionSchema>;
  changed?: z.infer<typeof expertChangedSchema>;
  ask?: Ask;
  wrap?: z.infer<typeof wrapSchema>;
};

// The talk about an exploration: Claude Code's conversation id, to go on
// with it, and what was said.
export type Conversation = { session: string | null; messages: Said[] };

const SESSION = /^<!-- conversation: ([\w-]+) -->$/m;
const META =
  /^<!-- (job|point|reply|question|changed|ask|wrap|pictures): (\{.*\}|\[.*\]) -->\n?/;
const WHO = {
  kobold: "**Kobold:**",
  you: "**You:**",
  tinker: "**Tinker:**",
  expert: "**Expert:**",
} as const;
// "tinker" is the helper who once built the prototypes; Doodle builds them
// itself now, and its build messages are still kept under that name, so
// conversations saved before read the same. The page shows them as Doodle's.
const MEMBERS = ["kobold", "you", "tinker", "expert"] as const;
const METAS = {
  job: tinkerJobSchema,
  point: expertPointSchema,
  reply: expertReplySchema,
  question: expertQuestionSchema,
  changed: expertChangedSchema,
  ask: askSchema,
  wrap: wrapSchema,
  pictures: chatPicturesSchema,
} as const;
type Meta = keyof typeof METAS;
const META_NAMES = Object.keys(METAS) as Meta[];

export function talkText(talk: Conversation): string {
  const head = talk.session ? [`<!-- conversation: ${talk.session} -->`] : [];
  const said = talk.messages.map((m) => {
    const metas = META_NAMES.map((name) =>
      m[name] ? `<!-- ${name}: ${JSON.stringify(m[name])} -->\n` : "",
    ).join("");
    return `${WHO[m.from]} ${metas}${m.text.trim()}`;
  });
  return `${[...head, ...said].join("\n\n")}\n`;
}

export function talkFrom(text: string): Conversation {
  const messages: Said[] = [];
  for (const line of text.split("\n")) {
    const from = MEMBERS.find((who) => line.startsWith(WHO[who])) ?? null;
    const last = messages.at(-1);
    if (from)
      messages.push({ from, text: line.slice(WHO[from].length).trim() });
    else if (last && !SESSION.test(line)) last.text += `\n${line}`;
  }
  return {
    session: SESSION.exec(text)?.[1] ?? null,
    messages: messages.map(withMetas),
  };
}

// A message with its job, point or reply taken out of its words, each
// when it reads.
function withMetas(said: Said): Said {
  let text = said.text.trim();
  const found: Partial<Said> = {};
  for (let meta = META.exec(text); meta; meta = META.exec(text)) {
    text = text.slice(meta[0].length).trim();
    const name = meta[1] as Meta;
    const read = readJson(meta[2] ?? "", METAS[name]);
    if (read) Object.assign(found, { [name]: read });
  }
  return { ...said, text, ...found };
}

function readJson(json: string, schema: z.ZodType): unknown {
  try {
    const parsed = schema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
