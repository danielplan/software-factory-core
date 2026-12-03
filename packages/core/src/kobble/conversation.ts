// The conversation about an exploration, as conversation.md keeps it: a
// group chat of the team, Doodle (the kobold who talks with them) and
// Tinker, who makes the prototypes. Each message after who said it, in
// bold; Tinker's starts with its job in a comment.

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

// Who said it: the team ("you"), Doodle ("kobold") or Tinker, whose
// message carries its job.
export type Said = {
  from: "kobold" | "you" | "tinker";
  text: string;
  job?: TinkerJob;
};

// The talk about an exploration: Claude Code's conversation id, to go on
// with it, and what was said.
export type Conversation = { session: string | null; messages: Said[] };

const SESSION = /^<!-- conversation: ([\w-]+) -->$/m;
const JOB = /^<!-- job: (\{.*\}) -->\n?/;
const WHO = {
  kobold: "**Kobold:**",
  you: "**You:**",
  tinker: "**Tinker:**",
} as const;
const MEMBERS = ["kobold", "you", "tinker"] as const;

export function talkText(talk: Conversation): string {
  const head = talk.session ? [`<!-- conversation: ${talk.session} -->`] : [];
  const said = talk.messages.map((m) => {
    const job = m.job ? `<!-- job: ${JSON.stringify(m.job)} -->\n` : "";
    return `${WHO[m.from]} ${job}${m.text.trim()}`;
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
    messages: messages.map(withJob),
  };
}

// A message with its job taken out of its words, when it has one that
// reads.
function withJob(said: Said): Said {
  const text = said.text.trim();
  const found = JOB.exec(text);
  if (!found) return { ...said, text };
  const rest = text.slice(found[0].length).trim();
  try {
    const job = tinkerJobSchema.safeParse(JSON.parse(found[1] ?? ""));
    return job.success
      ? { ...said, text: rest, job: job.data }
      : { ...said, text: rest };
  } catch {
    return { ...said, text: rest };
  }
}
