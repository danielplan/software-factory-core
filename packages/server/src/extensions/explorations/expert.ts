// The Expert in the exploration's chat: one member who looks at product,
// screens and tech together (guide expert.md). It jumps in by itself only at
// the moments that matter, at most once per moment: a new prototype made, a
// change that is a new screen, layout or step (Doodle's bigger path), a tech
// choice drawn; never after a small fix. Then
// it posts at most one point, the one the team would regret not hearing,
// resting on a rule from its rulebooks (no rule, no point), with what it
// would change on the board (the team presses Do it, and it makes the
// change itself: expert-does.ts), or nothing when nothing clears
// the bar. The team asks it any time with "@Expert …", and Doodle can ask
// it on the team's word. It waits while Doodle answers and posts once the
// chat is quiet; Doodle takes no turn for it, hearing of it with the team's
// next words. With "jumps in" off it only answers when asked. Doodle's turn
// after Doodle waits for its look (`afterLook`) and is not taken when it
// raised a point: the team answers that first.

import { randomUUID } from "node:crypto";

import type {
  Board,
  Claude,
  ExpertPoint,
  KobbleStore,
} from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import type { Act } from "./board-acts.ts";
import { ChatNews } from "./chat-news.ts";
import { ExpertAsks } from "./expert-asks.ts";
import { expertSettingsOf } from "./expert-files.ts";
import { withOptionNotes } from "./expert-options.ts";
import {
  type ExpertAnswer,
  expertGuide,
  expertPrompt,
  LOOK_RIGHTS,
  type Moment,
  readAnswer,
  pointProblem,
} from "./expert-prompt.ts";
import { allRules, ruleOf } from "./expert-rules.ts";
import { pointNote } from "./expert-words.ts";

const TIME_LIMIT_MS = 6 * 60_000;

export type ExpertOn = {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  onChange: () => void;
};

export class ExpertInChat {
  private readonly on: ExpertOn;
  // What Doodle has not heard yet.
  readonly news = new ChatNews();
  // Its step of asking, before Doodle draws (expert-asks.ts).
  readonly asks: ExpertAsks;
  // The explorations where it is looking now.
  private readonly looking = new Set<string>();
  // Its other work in each exploration (asking, explaining a point).
  private readonly busy = new Map<string, number>();
  // The moments it looked at, so each is looked at once.
  private readonly seen = new Set<string>();
  // Prototypes whose next change is a bigger one (a new screen, layout or
  // step), as Doodle said when it started on it.
  private readonly bigger = new Set<string>();
  // What waits for the chat to be quiet, by exploration.
  private readonly waiting = new Map<string, (() => void)[]>();
  // What waits for its look to be over, by exploration: told whether it
  // raised a point.
  private readonly afterLooks = new Map<
    string,
    ((pointed: boolean) => void)[]
  >();

  constructor(on: ExpertOn) {
    this.on = on;
    this.asks = new ExpertAsks({
      ...on,
      news: this.news,
      thinking: (id, work) => this.whileThinking(id, work),
    });
  }

  // Whether it is looking: the chat shows "Expert is thinking…".
  thinking(id: string): boolean {
    return this.looking.has(id) || (this.busy.get(id) ?? 0) > 0;
  }

  // Doodle is about to put an act on the board: a drawing or a choice is a
  // first drawing, which waits for the Expert's question (expert-asks.ts).
  async beforeDrawing(id: string, act: Act): Promise<void> {
    if (act.act === "drawing" || act.act === "choice")
      await this.asks.gate(id, "drawing");
  }

  // Work of its own that shows it thinking until it is over.
  async whileThinking<T>(id: string, work: () => Promise<T>): Promise<T> {
    this.busy.set(id, (this.busy.get(id) ?? 0) + 1);
    this.on.onChange();
    try {
      return await work();
    } finally {
      this.busy.set(id, (this.busy.get(id) ?? 1) - 1);
      this.on.onChange();
    }
  }

  // The next change Doodle builds in the prototype is a bigger one.
  biggerNext(id: string, key: string): void {
    this.bigger.add(`${id}/${key}`);
  }

  // Doodle is done building a prototype: a new one is a moment, and so is a
  // bigger change; a small change (a fix) is not.
  builtDone(id: string, key: string, act: "make" | "change"): void {
    if (act === "make") {
      this.moment(id, { kind: "made", prototype: key }, `made:${key}`);
      return;
    }
    if (!this.bigger.delete(`${id}/${key}`)) return;
    const once = `bigger:${key}:${randomUUID()}`;
    this.moment(id, { kind: "bigger", prototype: key }, once);
  }

  // A moment that matters: it looks by itself, once, unless the team
  // switched "jumps in" off or it is looking already.
  moment(id: string, moment: Moment, once: string): void {
    const store = this.on.store();
    if (!expertSettingsOf(store).speakUp) return;
    if (!this.exploring(id)) return;
    // While a question waits for the team, it does not jump in: one voice
    // at a time. The team can still ask it (@Expert).
    if (questionWaiting(this.on.talk(id))) return;
    const key = `${id}/${once}`;
    if (this.seen.has(key) || this.looking.has(id)) return;
    this.seen.add(key);
    this.whenQuiet(id, () => {
      void this.look(id, moment);
    });
  }

  // Asked, by the team (@Expert) or by Doodle on the team's word: it
  // answers, jumping in or not.
  ask(id: string, asked: string): void {
    this.whenQuiet(id, () => {
      void this.look(id, { kind: "asked", asked: asked.trim() });
    });
  }

  // The chat may be quiet now (Doodle's turn ended): what waited for it
  // goes on.
  quiet(id: string): void {
    if (this.on.talk(id).working) return;
    const waiting = this.waiting.get(id) ?? [];
    this.waiting.delete(id);
    for (const then of waiting) then();
  }

  // Once the chat is quiet and it is not looking (any more): whether it
  // raised a point in the look that was going on.
  afterLook(id: string, then: (pointed: boolean) => void): void {
    this.whenQuiet(id, () => {
      if (!this.looking.has(id)) {
        then(false);
        return;
      }
      this.afterLooks.set(id, [...(this.afterLooks.get(id) ?? []), then]);
    });
  }

  // Whether the exploration is still being explored: the Expert looks and
  // speaks only then.
  private exploring(id: string): boolean {
    return this.on.store().get("explorations", id)?.status === "exploring";
  }

  private whenQuiet(id: string, then: () => void): void {
    if (!this.on.talk(id).working) {
      then();
      return;
    }
    this.waiting.set(id, [...(this.waiting.get(id) ?? []), then]);
  }

  // One look, in a conversation of its own that reads and changes nothing;
  // what it found is posted once the chat is quiet.
  private async look(id: string, moment: Moment): Promise<void> {
    // What waited for the chat to be quiet may start after the exploration
    // left "exploring" (handed off, closed): then it does not look.
    if (!this.exploring(id)) return;
    this.looking.add(id);
    this.on.onChange();
    const session = randomUUID();
    const run = (prompt: string, resume: boolean) =>
      this.on.claude
        .run({
          cwd: this.on.project,
          prompt,
          ...LOOK_RIGHTS,
          instructions: expertGuide(),
          session: { id: session, resume },
          once: true,
          timeLimitMs: TIME_LIMIT_MS,
          onActivity: () => undefined,
        })
        .catch(() => ({ ok: false as const, text: "" }));
    let result = await run(expertPrompt(this.on, id, moment), false);
    // A point said wrong (too long, no rule, a prototype's letter) is
    // asked for again, fixed, once.
    const fix = result.ok ? pointProblem(result.text) : null;
    if (fix) result = await run(fix, true);
    const answer = result.ok ? readAnswer(result.text) : null;
    this.whenQuiet(id, () => {
      this.looking.delete(id);
      // No point arrives in a chat that is closed by now.
      const pointed = this.exploring(id)
        ? this.post(id, moment, answer)
        : false;
      this.on.onChange();
      const after = this.afterLooks.get(id) ?? [];
      this.afterLooks.delete(id);
      for (const then of after) then(pointed);
    });
  }

  // Its point in the chat, or nothing when nothing cleared the bar; whether
  // it posted one.
  private post(
    id: string,
    moment: Moment,
    answer: ExpertAnswer | null,
  ): boolean {
    const asked = moment.kind === "asked" ? moment.asked : undefined;
    if (answer) this.noteOptions(id, answer.options);
    const found = answer?.point;
    if (!found) {
      if (asked)
        this.news.add(
          id,
          `the team asked the Expert "${asked}"; it had nothing to add`,
        );
      return false;
    }
    // No established principle with a page to read it up, no point.
    const rule = ruleOf(allRules(), found.rule);
    if (!rule) {
      this.news.add(
        id,
        "the Expert had a point but nothing established to base it on; it said nothing",
      );
      return false;
    }
    const board = this.on.store().board(id);
    const thing = board.things.find((one) => one.id === found.on);
    const prototype = prototypeOf(thing, moment);
    const point: ExpertPoint = {
      id: `E-${randomUUID().slice(0, 8)}`,
      area: found.area,
      todo: found.todo,
      why: found.why,
      rule,
      ...given({ source: found.source }),
      ...steps(found.steps),
      ...given({ on: thing?.id, prototype, asked, change: found.change }),
      ...(found.change && found.preview ? { preview: found.preview } : {}),
      state: "open",
    };
    this.on.talk(id).post({ from: "expert", text: found.what, point });
    this.news.add(id, pointNote(found.what, point));
    return true;
  }

  // Its thoughts on the options of a choice not picked yet, each under its
  // option on the board.
  private noteOptions(id: string, notes: ExpertAnswer["options"]): void {
    if (notes.length === 0) return;
    const store = this.on.store();
    const noted = withOptionNotes(store.board(id), notes);
    if (noted) store.saveBoard(id, noted);
  }
}

// The example's steps that have words, when there are any.
function steps(said: string[] | null | undefined): { steps?: string[] } {
  const kept = (said ?? []).map((step) => step.trim()).filter(Boolean);
  return kept.length > 0 ? { steps: kept } : {};
}

// The parts that have words, trimmed; the others left out.
function given(
  parts: Record<string, string | null | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(parts).flatMap(([key, words]) =>
      words?.trim() ? [[key, words.trim()]] : [],
    ),
  );
}

// The prototype a point is about: the thing it names, when that is one,
// else the one the moment was about.
function prototypeOf(
  thing: Board["things"][number] | undefined,
  moment: Moment,
): string | undefined {
  if (thing?.kind === "prototype") return thing.key;
  return "prototype" in moment ? moment.prototype : undefined;
}

// A quick question in the chat that the team has not answered yet.
function questionWaiting(talk: Talk): boolean {
  return [...talk.messages, ...talk.after].some(
    (one) => one.ask !== undefined && !one.ask.answered,
  );
}
