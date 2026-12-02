// The reviewers of an exploration: the UI, tech and product experts. The
// team calls one over to a thing on the board (or to the whole board),
// with or without a question; Doodle can call one on the team's word; and
// each raises its hand by itself when something it watches changes (a
// prototype made, a choice drawn). Each look is a conversation of its own
// (guides ui-expert.md, tech-expert.md, product-expert.md), read-only: it reads the board,
// the plan card, the prototype's code and pictures, the product, and the
// team's house rules, and answers with one question back or a few
// numbered notes. The team fixes a note (Doodle takes it up), keeps it as
// it is, or asks why; what they did is logged, and may lead to a house
// rule (house-rules.ts).

import { randomUUID } from "node:crypto";

import {
  type Claude,
  type KobbleStore,
  type Review,
  type ReviewNote,
  type Reviewer,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { logDecision, reviewsOf, saveReviews } from "./review-files.ts";
import { explorationOf } from "./actions.ts";
import { LOOK_RIGHTS, lookGuide, lookPrompt } from "./look-prompt.ts";
import {
  changedSince,
  readAnswer,
  REVIEWER_NAMES,
  type ReviewAnswer,
  sawOf,
} from "./review-prompt.ts";
import { proposeRules } from "./house-rules.ts";
import { fixWords, heardWords, keptWords, toWords } from "./review-words.ts";

const TIME_LIMIT_MS = 6 * 60_000;
// A raised hand: at most once in this long per reviewer and exploration.
const HAND_REST_MS = 10 * 60_000;
// How long a raised hand waits before it looks; KOBBLE_HAND_DELAY_MS sets
// another (the tests).
const HAND_DELAY_MS = 90_000;
const handDelay = () =>
  Number(process.env.KOBBLE_HAND_DELAY_MS ?? "") || HAND_DELAY_MS;

const NOTE_STATE: Record<"fix" | "keep" | "open", ReviewNote["state"]> = {
  fix: "fix",
  keep: "kept",
  open: "open",
};

export type Call = {
  by: Reviewer;
  on: string | null;
  asked: string | null;
  called: Review["called"];
};

export type ReviewersOptions = {
  project: string;
  root: string;
  claude: Claude;
  store: () => KobbleStore;
  onChange: () => void;
  // Doodle hears what a reviewer said, with the team's next words.
  heard: (exploration: string, words: string) => void;
  // A note the team wants fixed (or a tech note kept, to write on the plan
  // card), passed to Doodle as their words.
  fix: (exploration: string, words: string) => void;
};

export class ExplorationReviewers {
  private readonly options: ReviewersOptions;
  // What each look is doing now, by review id: its last step.
  private readonly doing = new Map<string, string>();
  private readonly hands = new Map<string, number>();
  constructor(options: ReviewersOptions) {
    this.options = options;
  }

  doingOf(review: string): string | null {
    return this.doing.get(review) ?? null;
  }

  // Called over: a new look starts now, in the background.
  call(exploration: string, call: Call): Review {
    const store = this.options.store();
    explorationOf(store, exploration);
    if (
      call.on &&
      !store.board(exploration).things.some((one) => one.id === call.on)
    )
      throw new Refused(`There is no thing “${call.on}” on the board.`);
    const all = reviewsOf(store, exploration).reviews;
    if (all.some((one) => one.by === call.by && one.status === "looking"))
      throw new Refused(`The ${REVIEWER_NAMES[call.by]} is already looking.`);
    const review: Review = {
      id: `R-${String(all.length + 1)}`,
      by: call.by,
      on: call.on,
      asked: call.asked?.trim() || null,
      called: call.called,
      status: "looking",
      started: new Date().toISOString(),
      finished: null,
      session: randomUUID(),
      question: null,
      answer: null,
      said: null,
      notes: [],
      problem: null,
      seen: call.called !== "hand",
      saw: sawOf(store.board(exploration)),
    };
    saveReviews(store, exploration, { reviews: [...all, review] });
    this.options.onChange();
    void this.look(exploration, review.id, false);
    return review;
  }

  // Something a reviewer watches changed: after a moment (so it looks at
  // what has settled, not at a thing still changing) it looks at the whole
  // board by itself, starting from what is new since its last look; never
  // while it is looking, nor more than once in a while, nor when nothing
  // changed.
  raise(exploration: string, by: Reviewer): void {
    const key = `${exploration}/${by}`;
    const last = this.hands.get(key) ?? 0;
    if (Date.now() - last < HAND_REST_MS) return;
    this.hands.set(key, Date.now());
    setTimeout(() => {
      try {
        this.raiseNow(exploration, by);
      } catch {
        // Gone meanwhile: the hand stays down.
      }
    }, handDelay()).unref();
  }

  private raiseNow(exploration: string, by: Reviewer): Review | null {
    const store = this.options.store();
    if (store.get("explorations", exploration)?.status !== "exploring")
      return null;
    const mine = reviewsOf(store, exploration).reviews.filter(
      (one) => one.by === by,
    );
    if (mine.some((one) => one.status === "looking")) return null;
    const changed = changedSince(
      store.board(exploration),
      mine.at(-1)?.saw ?? null,
    );
    if (changed?.length === 0) return null;
    return this.call(exploration, {
      by,
      on: null,
      asked: null,
      called: "hand",
    });
  }

  // The team answered the question it asked back: it goes on looking.
  answer(exploration: string, id: string, words: string): Review {
    const review = this.reviewOf(exploration, id);
    if (review.status !== "asking")
      throw new Refused(`${id} is not waiting for an answer.`);
    const now = this.save(exploration, {
      ...review,
      status: "looking",
      answer: words.trim(),
    });
    void this.look(exploration, id, true);
    return now;
  }

  // The team did something with a note: fix it (Doodle takes it up), keep
  // it as it is (with why), or open it again.
  note(
    exploration: string,
    id: string,
    n: number,
    act: { act: "fix" | "keep" | "open"; reason?: string },
  ): Review {
    const review = this.reviewOf(exploration, id);
    const note = review.notes.find((one) => one.n === n);
    if (!note) throw new Refused(`${id} has no note ${String(n)}.`);
    const state = NOTE_STATE[act.act];
    const reason = act.reason?.trim();
    const changed: ReviewNote = {
      ...note,
      state,
      ...(state === "kept" && reason ? { reason } : {}),
    };
    if (state !== "kept") delete changed.reason;
    const now = this.save(exploration, {
      ...review,
      notes: review.notes.map((one) => (one.n === n ? changed : one)),
    });
    logDecision(this.options.store(), {
      exploration,
      review: id,
      n,
      by: review.by,
      what: note.what,
      suggestion: note.suggestion,
      act: state,
      ...(changed.reason ? { reason: changed.reason } : {}),
    });
    if (state === "fix") this.options.fix(exploration, fixWords(review, note));
    if (state === "kept" && (review.by === "tech" || review.by === "product"))
      this.options.fix(exploration, keptWords(review, changed));
    if (now.notes.every((one) => one.state !== "open"))
      void proposeRules(this.options).then(() => {
        this.options.onChange();
      });
    return now;
  }

  // A raised hand the team has looked at.
  seen(exploration: string, id: string): Review {
    return this.save(exploration, {
      ...this.reviewOf(exploration, id),
      seen: true,
    });
  }

  private reviewOf(exploration: string, id: string): Review {
    const review = reviewsOf(this.options.store(), exploration).reviews.find(
      (one) => one.id === id,
    );
    if (!review) throw new Refused(`${exploration} has no review ${id}.`);
    return review;
  }

  private save(exploration: string, review: Review): Review {
    const store = this.options.store();
    const all = reviewsOf(store, exploration).reviews;
    saveReviews(store, exploration, {
      reviews: all.map((one) => (one.id === review.id ? review : one)),
    });
    this.options.onChange();
    return review;
  }

  // One look: the reviewer's conversation, started or (after the team's
  // answer) continued; what it gave is kept.
  private async look(
    exploration: string,
    id: string,
    resume: boolean,
  ): Promise<void> {
    const review = this.reviewOf(exploration, id);
    const prompt = resume
      ? `The team answered your question: "${review.answer ?? ""}". Now finish your check and end with the JSON block, as your guide says.`
      : lookPrompt(this.options, exploration, review);
    const result = await this.options.claude
      .run({
        cwd: this.options.project,
        prompt,
        ...LOOK_RIGHTS,
        instructions: lookGuide(review.by),
        session: { id: review.session, resume },
        timeLimitMs: TIME_LIMIT_MS,
        onActivity: (line) => {
          this.doing.set(id, line.replace(/^Running: /, ""));
          this.options.onChange();
        },
      })
      .catch((error: unknown) => ({
        ok: false as const,
        error: error instanceof Error ? error.message : String(error),
      }));
    this.doing.delete(id);
    const now = this.reviewOf(exploration, id);
    if (!result.ok) {
      this.save(exploration, {
        ...now,
        status: "failed",
        finished: new Date().toISOString(),
        problem: result.error ?? "It stopped without an answer.",
      });
      return;
    }
    const answer = readAnswer(result.text);
    if (!answer) {
      this.save(exploration, {
        ...now,
        status: "failed",
        finished: new Date().toISOString(),
        problem: "Its answer could not be read.",
      });
      return;
    }
    this.kept(exploration, now, answer, resume);
  }

  private kept(
    exploration: string,
    review: Review,
    answer: ReviewAnswer,
    resumed: boolean,
  ): void {
    // One question back, once: after the answer it must judge.
    if (answer.question_back && !resumed && answer.notes.length === 0) {
      this.save(exploration, {
        ...review,
        status: "asking",
        question: answer.question_back.trim(),
      });
      this.options.heard(
        exploration,
        `called the ${REVIEWER_NAMES[review.by]}${toWords(review, "to")}; it asks them first: ${answer.question_back.trim()}`,
      );
      return;
    }
    const things = new Set(
      this.options
        .store()
        .board(exploration)
        .things.map((one) => one.id),
    );
    const notes: ReviewNote[] = answer.notes.slice(0, 3).map((note, at) => ({
      n: at + 1,
      // The thing it is about, when it is on the board; else where the team
      // pointed it.
      on: note.on && things.has(note.on) ? note.on : review.on,
      where: note.where,
      what: note.what,
      suggestion: note.suggestion,
      why: note.why,
      ...(note.undo ? { undo: note.undo } : {}),
      ...(note.fine_if?.trim() ? { fineIf: note.fine_if.trim() } : {}),
      sourceKind: note.source_kind,
      source: note.source,
      state: "open",
    }));
    const done = this.save(exploration, {
      ...review,
      status: "done",
      finished: new Date().toISOString(),
      said: answer.said?.trim() || null,
      notes,
    });
    // A raised hand with nothing to say goes down by itself.
    if (review.called === "hand" && notes.length === 0)
      this.save(exploration, { ...done, seen: true });
    if (notes.length > 0) this.options.heard(exploration, heardWords(done));
  }
}
