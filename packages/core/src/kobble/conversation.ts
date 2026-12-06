// The conversation about an exploration, as conversation.md keeps it: a
// group chat of the team, Doodle (the kobold who talks with them), Tinker,
// who makes the prototypes, and the Expert, who speaks up when it matters.
// Each message after who said it, in bold; Tinker's starts with its job in
// a comment, the Expert's with its point (or the point it answers),
// Doodle's with its quick question when it asked one.

import { z } from "zod";

// What Tinker is on: making or changing one prototype, since when, how it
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

const smallerSchema = z.object({
  area: z.enum(EXPERT_AREAS),
  what: z.string(),
  todo: z.string(),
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

// The Expert's one point in a message (what could happen is the message's
// words): what to do, why, the rule it rests on, what happens as a
// concrete example in a few steps, where it came from exactly, the
// thing on the board and
// the prototype it is about, the smaller notes folded under it, and what
// the team did with it (fix it, keep it, with why).
export const expertPointSchema = z.object({
  id: z.string(),
  area: z.enum(EXPERT_AREAS),
  todo: z.string(),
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
  smaller: z.array(smallerSchema),
  state: z.enum(["open", "fix", "kept"]),
  reason: z.string().optional(),
});
export type ExpertPoint = z.infer<typeof expertPointSchema>;

// The Expert's answer to Why?: a reply quoting its point.
export const expertReplySchema = z.object({
  point: z.string(),
  quote: z.string(),
});

// A quick question of Doodle's under its message, answered in the chat
// with a tap: a few short answers to pick from (`answers`: one, or several
// when `several`; the person's own words always count too), or a statement
// to confirm (`confirm`). Once answered it folds to what was picked, or to
// "in own words" when the person wrote something else instead; it is never
// answered twice.
export const ASK_LIMITS = { chips: { min: 2, max: 4 }, label: 40, line: 80 };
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
  label: z.string().min(1).max(ASK_LIMITS.label),
  line: z.string().max(ASK_LIMITS.line).optional(),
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
]);
type Ask = z.infer<typeof askSchema>;

// Who said it: the team ("you"), Doodle ("kobold"), whose message may
// carry a quick question, Tinker, whose message carries its job, or the
// Expert, whose message carries its point or the point it answers.
export type Said = {
  from: "kobold" | "you" | "tinker" | "expert";
  text: string;
  job?: TinkerJob;
  point?: ExpertPoint;
  reply?: z.infer<typeof expertReplySchema>;
  ask?: Ask;
};

// The talk about an exploration: Claude Code's conversation id, to go on
// with it, and what was said.
export type Conversation = { session: string | null; messages: Said[] };

const SESSION = /^<!-- conversation: ([\w-]+) -->$/m;
const META = /^<!-- (job|point|reply|ask): (\{.*\}) -->\n?/;
const WHO = {
  kobold: "**Kobold:**",
  you: "**You:**",
  tinker: "**Tinker:**",
  expert: "**Expert:**",
} as const;
const MEMBERS = ["kobold", "you", "tinker", "expert"] as const;
const METAS = {
  job: tinkerJobSchema,
  point: expertPointSchema,
  reply: expertReplySchema,
  ask: askSchema,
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
