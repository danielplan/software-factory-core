// The Expert asking the team one question about their own business, before
// Doodle draws anything (guide expert-asks.md), and once more before
// hand-off when something important is still assumed. It is a step of its
// own, not one of the Expert's points: a separate turn that only asks, so
// it asks what the checking turn never did. The question lands in the chat
// as the Expert's message (no Fix it or Keep it); Doodle's tool call to
// draw, make a prototype or hand off is refused with it, so the answer
// comes first. The team answers with their next words, or "skip", which is
// when Doodle may draw.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Board,
  type Claude,
  type KobbleStore,
  talkingModel,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import type { Talk } from "../../coach/talk.ts";
import { inLanguage } from "../../language.ts";
import { logged } from "../../kobble/logged-store.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import type { ChatNews } from "./chat-news.ts";
import { expertSettingsOf } from "./expert-files.ts";
import { chatLine, lastJson } from "./expert-prompt.ts";
import { namesALetter } from "./expert-rules.ts";
import { productPicture } from "./product-picture.ts";

// When it asks: before the first drawing (a drawing, a choice with its
// ways, a first prototype), or before hand-off.
export type AskWhen = "drawing" | "hand-off";

const TIME_LIMIT_MS = 4 * 60_000;
// The chat it reads: the whole of what was said lately, so it sees what
// the team answered already.
const LATELY = 40;

// How long its question's parts may be.
export const QUESTION_LIMITS = { ask: 140, takes: 110, would: 140 } as const;

const words = z.string().trim().min(1);

function answerSchemaOf(limit: boolean) {
  const most = (length: number) => (limit ? words.max(length) : words);
  return z.object({
    question: z
      .object({
        ask: most(QUESTION_LIMITS.ask),
        takes_for_granted: most(QUESTION_LIMITS.takes),
        would_change: most(QUESTION_LIMITS.would).nullish(),
      })
      .nullable(),
    also: z.array(z.string()).nullish(),
  });
}
const answerSchema = answerSchemaOf(true);
type Answer = z.infer<typeof answerSchema>;
export type Question = NonNullable<Answer["question"]>;

// Its answer read: the question, or none; null when there is no JSON block
// that fits (taken as nothing to ask).
export function readQuestion(text: string): Answer | null {
  const parsed = answerSchema.safeParse(lastJson(text));
  return parsed.success ? parsed.data : null;
}

// What to tell it when its question fits but is said wrong: a part too
// long, or a prototype named by its letter; null when it is fine.
export function questionProblem(text: string): string | null {
  const parsed = answerSchemaOf(false).safeParse(lastJson(text));
  const question = parsed.success ? parsed.data.question : null;
  if (!question) return null;
  const problems = [
    ["ask", question.ask, QUESTION_LIMITS.ask],
    ["takes_for_granted", question.takes_for_granted, QUESTION_LIMITS.takes],
    ["would_change", question.would_change ?? "", QUESTION_LIMITS.would],
  ]
    .filter(([, said, most]) => String(said).length > Number(most))
    .map(
      ([key, , most]) => `\`${String(key)}\` at most ${String(most)} letters`,
    );
  if ([question.ask, question.takes_for_granted].some(namesALetter))
    problems.push(
      'never name a prototype by its letter ("A", "prototype B"): say "the prototype", or what it shows',
    );
  return problems.length > 0
    ? `Say the same question again, ending with the same JSON block, fixed: ${problems.join("; ")}.`
    : null;
}

// Its guide: how it asks, and the plain words of "How you say it" from the
// guide for saying a point, which apply to its question too.
export function askGuide(): string {
  const read = (name: string) => readFileSync(join(guidesFolder, name), "utf8");
  const saying = read("expert-answer.md");
  const from = saying.indexOf("## How you say it");
  const to = saying.indexOf("## Your answer");
  const wording = from >= 0 && to > from ? saying.slice(from, to) : "";
  return inLanguage([read("expert-asks.md"), wording].join("\n\n"));
}

// It reads the product's pages (docs/) and nothing else, and changes
// nothing.
const ASK_RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob"],
  deny: ["Read(**/.env*)"],
};

const WHEN: Record<AskWhen, string> = {
  drawing: [
    "Doodle is about to draw the first thing for the team (a drawing, the ways to choose from, or the first prototype).",
    "Ask your one question now, before anything is drawn, or ask nothing.",
  ].join(" "),
  "hand-off": [
    "Doodle is about to hand the exploration off to be built.",
    "The team has answered what was asked before (see the chat).",
    "Ask only about what the plan still assumes and nobody answered, and only when it is important; else ask nothing.",
  ].join(" "),
};

export function askPrompt(
  on: { store: () => KobbleStore; root: string; project: string },
  id: string,
  when: AskWhen,
): string {
  const store = on.store();
  const exploration = explorationOf(store, id);
  const said = store.conversation(id).messages;
  return [
    `Exploration ${id}, "${exploration.title}". ${WHEN[when]}`,
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    "",
    "## The idea",
    exploration.idea || "(none)",
    "",
    "## The board",
    boardText(exploration, store.board(id)),
    "",
    "## The plan card",
    cardText(store.card(id)),
    "",
    "## The chat",
    ...said.slice(-LATELY).map(chatLine),
    "",
    "## The products",
    productPicture(on.root, on.project),
  ].join("\n");
}

type AskOn = {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  onChange: () => void;
  news: ChatNews;
  // The chat shows "Expert is thinking…" while the work runs.
  thinking: <T>(id: string, work: () => Promise<T>) => Promise<T>;
};

export class ExpertAsks {
  private readonly on: AskOn;
  // What is being asked now, by exploration: Doodle may call several tools
  // at once, and they all hear the one outcome.
  private readonly running = new Map<string, Promise<string | null>>();
  // Where it asked and had nothing to ask, so it is not asked again.
  private readonly nothing = new Set<string>();

  constructor(on: AskOn) {
    this.on = on;
  }

  // Doodle is about to draw, make a prototype or hand off: refused with why
  // while the team has a question to answer, asking it first when it is
  // due. Returns when Doodle may go on.
  async gate(id: string, when: AskWhen): Promise<void> {
    const open = openQuestion(this.on.talk(id));
    if (open) throw new Refused(waiting(open.text));
    if (!this.due(id, when)) return;
    const running = this.running.get(id) ?? this.start(id, when);
    const asked = await running;
    if (asked) throw new Refused(asked);
  }

  // The team spoke (not to the Expert): the open question is answered, and
  // Doodle may draw.
  teamSaid(id: string): void {
    const talk = this.on.talk(id);
    const open = (one: { question?: { answered?: boolean } }) =>
      one.question !== undefined && !one.question.answered;
    while (
      talk.rewrite(open, (one) => ({
        ...one,
        question: {
          ...(one.question as NonNullable<typeof one.question>),
          answered: true,
        },
      }))
    );
  }

  private due(id: string, when: AskWhen): boolean {
    const store = this.on.store();
    const exploration = store.get("explorations", id);
    if (exploration?.status !== "exploring" || !exploration.idea.trim())
      return false;
    if (!expertSettingsOf(store).speakUp) return false;
    if (this.nothing.has(`${id}/${when}`)) return false;
    const talk = this.on.talk(id);
    if (
      [...talk.messages, ...talk.after].some(
        (one) => one.question?.when === when,
      )
    )
      return false;
    return when === "hand-off" || !drawnOn(store.board(id));
  }

  private start(id: string, when: AskWhen): Promise<string | null> {
    const run = this.on
      .thinking(id, () => this.ask(id, when))
      .finally(() => this.running.delete(id));
    this.running.set(id, run);
    return run;
  }

  // One turn of its own: the question posted in the chat, and what Doodle
  // is told; null when it had nothing to ask (or could not).
  private async ask(id: string, when: AskWhen): Promise<string | null> {
    const session = randomUUID();
    const run = (prompt: string, resume: boolean) =>
      this.on.claude
        .run({
          cwd: this.on.project,
          prompt,
          ...ASK_RIGHTS,
          instructions: askGuide(),
          session: { id: session, resume },
          once: true,
          timeLimitMs: TIME_LIMIT_MS,
          onActivity: () => undefined,
        })
        .catch(() => ({ ok: false as const, text: "" }));
    let result = await run(askPrompt(this.on, id, when), false);
    const fix = result.ok ? questionProblem(result.text) : null;
    if (fix) result = await run(fix, true);
    const answer = result.ok ? readQuestion(result.text) : null;
    const question = answer?.question ?? null;
    this.log(id, when, result.ok, answer);
    if (!question || !this.stillExploring(id)) {
      this.nothing.add(`${id}/${when}`);
      return null;
    }
    const takes = question.takes_for_granted.trim().replace(/\.$/, "");
    this.on.talk(id).post({
      from: "expert",
      text: question.ask,
      question: { when, takes },
    });
    this.on.news.add(id, questionNote(question.ask, takes));
    return justAsked(question.ask);
  }

  private stillExploring(id: string): boolean {
    return this.on.store().get("explorations", id)?.status === "exploring";
  }

  // For a study: what it asked, and which model asked it.
  private log(
    id: string,
    when: AskWhen,
    ok: boolean,
    answer: Answer | null,
  ): void {
    logged(this.on.store(), id, () => [
      {
        event: "expert-asked",
        when,
        model: talkingModel(this.on.root) ?? "default",
        outcome: outcomeOf(ok, answer),
        ...(answer?.question
          ? {
              question: answer.question.ask,
              takes_for_granted: answer.question.takes_for_granted,
              would_change: answer.question.would_change ?? null,
              also: answer.also ?? [],
            }
          : {}),
      },
    ]);
  }
}

function outcomeOf(ok: boolean, answer: Answer | null): string {
  if (!ok) return "failed";
  return answer?.question ? "asked" : "nothing";
}

// The newest question the team has not answered, as its message.
export function openQuestion(talk: Talk): { text: string } | null {
  const open = [...talk.messages, ...talk.after].findLast(
    (one) => one.question !== undefined && !one.question.answered,
  );
  return open ? { text: open.text } : null;
}

// Something drawn already: a drawing, a choice or a prototype.
function drawnOn(board: Board): boolean {
  return board.things.some((one) =>
    ["drawing", "choice", "prototype"].includes(one.kind),
  );
}

// What Doodle is told when the question was just asked.
function justAsked(question: string): string {
  return [
    `The Expert has just asked the team a question, and it is in the chat now: "${question}".`,
    "Do not draw, make a prototype or hand off yet: the team's answer comes first.",
    "End your answer now with one short line (that you wait for their answer, for example), without asking it again.",
    'Their next words answer it, "skip" meaning no answer; then draw with what they said.',
  ].join(" ");
}

// What Doodle is told while the question is still open.
function waiting(question: string): string {
  return [
    `The Expert's question to the team is still open in the chat: "${question}".`,
    "Do not draw, make a prototype or hand off until the team has spoken.",
    "End your answer now with one short line.",
  ].join(" ");
}

// What Doodle hears with the team's next words.
function questionNote(question: string, takes: string): string {
  return [
    `the Expert asked the team before the drawing: "${question}" (the plan assumes ${takes}).`,
    `The team's next words are their answer, "skip" meaning they have none:`,
    "draw with their answer, do not ask the question again, and do not answer it for them",
  ].join(" ");
}
