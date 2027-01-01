// What the Factory page shows of a card the factory waits on, or the
// builder got stuck on (api.ts's WorkView carries both).

import type { HaltView } from "./halt-view.ts";

// A card the factory waits on: its question, in the shape the Factory page
// can answer when the agent wrote one (ask), else as text.
export type Asking = {
  number: number;
  title: string;
  url: string;
  text: string;
  since?: string;
  ask: {
    about: string;
    where: string;
    question: string;
    answers: { key: string; answer: string; means: string }[];
    suggested: string | null;
    // Asked with `ask`: its kind, and what is behind Read more.
    kind?: "decide" | "need" | "cant";
    more?: string;
    // A newer decision overtook the card (cards/readiness.ts).
    overtaken?: true;
  } | null;
};

// A card the builder got stuck on, waiting in Backlog for the owner: its
// last word on it (a question, or why it gave up, as the note says), the
// question in the page's shape when it asked one, and since when.
export type StuckView = Omit<Asking, "text"> & {
  text: string;
  note: string;
  since: string;
  // Its branch is open by hand in a copy outside the factory's: where, and
  // whether that copy has nothing uncommitted (then Take it back).
  heldIn?: { folder: string; clean: boolean } | null;
  // How its last session ended, from the builder's typed finish; none for
  // a stop that came without one.
  finish?: Finish | null;
  // Nothing is asked: why it stopped, said without an answer box.
  halt?: HaltView | null;
};

// How a builder's session ended, by its typed finish (the builder's
// finish tool): the Factory page reads the kind of stop and its fields from
// it. Each result has the fields it must have, all in plain words.
export type Finish =
  // `already`: nothing was changed, the card was done already.
  | { result: "done"; description: string; already?: boolean }
  // Not finished, nothing wrong (it ran out of sessions): Paused.
  | { result: "continue"; done: string; next: string }
  | {
      result: "needs_you";
      question: string;
      why: string;
      answers: FinishAnswer[];
      suggested: string;
      finished: string;
      // The question is what should be true: it is explored.
      goal?: true;
    }
  | {
      result: "factory_problem";
      failed: string;
      tried: string;
      instead: string;
      // Only for a problem with Kobble itself: its words for Kobble's
      // public board, in general words, and where the post is once sent.
      kobble?: { title: string; what: string; expected: string };
      sent?: string;
      // Held before it was built: it is Kobble's to fix (readiness.ts).
      held?: true;
    }
  | { result: "gave_up"; done: string; missing: string; why: string };

export type FinishAnswer = { key: string; answer: string; means: string };
