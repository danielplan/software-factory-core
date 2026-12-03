// A reviewer raising its hand by itself: something it watches changed (a
// prototype made, a choice drawn, a part of the plan written), so after a
// moment (it looks at what has settled, not at a thing still changing) it
// looks at the whole board, starting from what is new since its last look.
// Never when the team switched speaking up off, while it is looking, more
// than once in a while, or when nothing changed.

import type { KobbleStore, Review, Reviewer } from "@software-factory/core";

import { reviewerSettingsOf, reviewsOf } from "./review-files.ts";
import { changedSince } from "./review-prompt.ts";
import type { Call } from "./reviewers.ts";

// A raised hand: at most once in this long per reviewer and exploration.
const HAND_REST_MS = 10 * 60_000;
// How long a raised hand waits before it looks; KOBBLE_HAND_DELAY_MS sets
// another (the tests).
const HAND_DELAY_MS = 90_000;
const handDelay = () =>
  Number(process.env.KOBBLE_HAND_DELAY_MS ?? "") || HAND_DELAY_MS;

export class Hands {
  private readonly on: {
    store: () => KobbleStore;
    call: (exploration: string, call: Call) => Review;
  };
  private readonly last = new Map<string, number>();

  constructor(on: Hands["on"]) {
    this.on = on;
  }

  raise(exploration: string, by: Reviewer): void {
    if (!reviewerSettingsOf(this.on.store()).speakUp) return;
    const key = `${exploration}/${by}`;
    if (Date.now() - (this.last.get(key) ?? 0) < HAND_REST_MS) return;
    this.last.set(key, Date.now());
    setTimeout(() => {
      try {
        this.now(exploration, by);
      } catch {
        // Gone meanwhile: the hand stays down.
      }
    }, handDelay()).unref();
  }

  private now(exploration: string, by: Reviewer): Review | null {
    const store = this.on.store();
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
    return this.on.call(exploration, {
      by,
      on: null,
      asked: null,
      called: "hand",
    });
  }
}
