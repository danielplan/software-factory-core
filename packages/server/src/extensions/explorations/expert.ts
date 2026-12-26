// The Expert in the exploration's chat: one member who looks at product,
// screens and tech together (its folder, and guide expert.md). The code never
// makes it look: who asks it is said in its own text (its SKILL.md says
// when), which Doodle reads and follows, and the team writes "@Expert …".
// It posts at most one point, resting on a rule from its rulebooks (no
// rule, no point), with what it would change on the board (the team presses
// Do it, and it makes the change itself: expert-does.ts). It waits while
// Doodle answers and posts once the chat is quiet; Doodle takes no turn for
// it, hearing of it with the team's next words.

import { randomUUID } from "node:crypto";

import {
  type Claude,
  type ExpertPoint,
  type KobbleStore,
  runsApp,
} from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import type { Act } from "./board-acts.ts";
import { ChatNews } from "./chat-news.ts";
import { logged } from "../../kobble/logged-store.ts";
import { ExpertAsks } from "./expert-asks.ts";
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
import { expertRun } from "./expert-run.ts";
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

  // Asked, by the team (@Expert) or by Doodle: it answers.
  ask(id: string, asked: string, by: "person" | "kobold"): void {
    logged(this.on.store(), id, () => [
      { event: "expert-called", by, asked: asked.trim() },
    ]);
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
    const run = expertRun(this.on, {
      rights: LOOK_RIGHTS,
      instructions: expertGuide(this.on.root),
      timeLimitMs: TIME_LIMIT_MS,
    });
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
      logged(this.on.store(), id, () => [
        {
          event: "expert-looked",
          asked: moment.asked,
          outcome: outcomeOf(answer, pointed),
        },
      ]);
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
    const { asked } = moment;
    if (answer) this.noteOptions(id, answer.options);
    const found = answer?.point;
    if (!found) {
      if (asked)
        this.news.add(
          id,
          `the Expert was asked "${asked}"; it had nothing to add`,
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
    const prototype = thing && runsApp(thing) ? thing.key : undefined;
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

// How a look ended, for the usage log.
function outcomeOf(answer: ExpertAnswer | null, pointed: boolean): string {
  if (!answer) return "failed";
  return pointed ? "point" : "nothing";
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
