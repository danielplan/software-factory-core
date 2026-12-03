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
  type Round,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { Hands } from "./review-hands.ts";
import { logDecision, reviewsOf, saveReviews } from "./review-files.ts";
import {
  firstWords,
  type PanelOn,
  panelStep,
  startPanel,
} from "./review-panel-runs.ts";
import { explorationOf } from "./actions.ts";
import { LOOK_RIGHTS, lookGuide } from "./look-prompt.ts";
import {
  notesFrom,
  readAnswer,
  REVIEWER_NAMES,
  type ReviewAnswer,
  sawOf,
} from "./review-prompt.ts";
import { proposeRules } from "./house-rules.ts";
import { fixWords, heardWords, keptWords, toWords } from "./review-words.ts";

const TIME_LIMIT_MS = 6 * 60_000;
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
  // The panel look it is part of (review-panel.ts).
  round?: string;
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
  private readonly hands = new Hands({
    store: () => this.options.store(),
    call: (exploration, call) => this.call(exploration, call),
  });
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
    const kept = reviewsOf(store, exploration);
    const all = kept.reviews;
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
      ...(call.round ? { round: call.round } : {}),
    };
    saveReviews(store, exploration, { ...kept, reviews: [...all, review] });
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
    this.hands.raise(exploration, by);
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

  // Look at everything: the three experts at once, on the whole board, and
  // one short list once they all looked (review-panel-runs.ts).
  panel(exploration: string, called: Round["called"]): Round {
    return startPanel(this.panelOn, exploration, called);
  }

  private readonly panelOn: PanelOn = {
    options: () => this.options,
    call: (exploration, call) => this.call(exploration, call),
  };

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
    const now = reviewsOf(store, exploration);
    saveReviews(store, exploration, {
      ...now,
      reviews: now.reviews.map((one) => (one.id === review.id ? review : one)),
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
      : firstWords(this.options, exploration, review);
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
      panelStep(this.options, exploration, now.round);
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
      panelStep(this.options, exploration, now.round);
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
    // One question back, once: after the answer it must judge. On the
    // panel it never asks back.
    if (
      answer.question_back &&
      !resumed &&
      !review.round &&
      answer.notes.length === 0
    ) {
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
    const notes = notesFrom(
      answer,
      review,
      this.options.store().board(exploration),
    );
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
    if (review.round) panelStep(this.options, exploration, review.round);
    else if (notes.length > 0)
      this.options.heard(exploration, heardWords(done));
  }
}
