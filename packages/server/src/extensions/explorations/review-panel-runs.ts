// Running a panel look (review-panel.ts): the round is kept beside the
// board with the three experts' looks, each started as a call of its own;
// once every one has finished, the short list is made, kept on the round,
// and Doodle hears it.

import type { Review, Round } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { lookPrompt } from "./look-prompt.ts";
import { reviewsOf, saveReviews } from "./review-files.ts";
import {
  finished,
  newRound,
  PANEL,
  PANEL_WORDS,
  panelWords,
  shortList,
} from "./review-panel.ts";
import type { Call, ReviewersOptions } from "./reviewers.ts";

export type PanelOn = {
  options: () => ReviewersOptions;
  call: (exploration: string, call: Call) => Review;
};

export function startPanel(
  on: PanelOn,
  exploration: string,
  called: Round["called"],
): Round {
  const options = on.options();
  const store = options.store();
  explorationOf(store, exploration);
  const now = reviewsOf(store, exploration);
  if (now.reviews.some((one) => one.status === "looking"))
    throw new Refused("An expert is still looking: wait for it first.");
  const round = newRound(now, called);
  saveReviews(store, exploration, {
    ...now,
    rounds: [...(now.rounds ?? []), round],
  });
  const looks = PANEL.map(
    (by) =>
      on.call(exploration, {
        by,
        on: null,
        asked: null,
        called,
        round: round.id,
      }).id,
  );
  return saveRound(options, exploration, { ...round, reviews: looks });
}

// A look's first words: as any look's, and on the panel what that means.
export function firstWords(
  options: ReviewersOptions,
  exploration: string,
  review: Review,
): string {
  const words = lookPrompt(options, exploration, review);
  return review.round ? `${words}\n\n${PANEL_WORDS}` : words;
}

// One of the panel's looks finished: once all did, the short list.
export function panelStep(
  options: ReviewersOptions,
  exploration: string,
  id: string | undefined,
): void {
  if (!id) return;
  const now = reviewsOf(options.store(), exploration);
  const round = now.rounds?.find((one) => one.id === id);
  if (round?.status !== "looking") return;
  const looks = finished(now, round);
  if (!looks) return;
  void shortList(options.claude, options.project, looks).then((list) => {
    const failed = looks.every((one) => one.status === "failed");
    const done = saveRound(options, exploration, {
      ...round,
      ...list,
      status: failed ? "failed" : "done",
      finished: new Date().toISOString(),
    });
    options.heard(exploration, panelWords(done, looks));
  });
}

function saveRound(
  options: ReviewersOptions,
  exploration: string,
  round: Round,
): Round {
  const store = options.store();
  const now = reviewsOf(store, exploration);
  saveReviews(store, exploration, {
    ...now,
    rounds: (now.rounds ?? []).map((one) =>
      one.id === round.id ? round : one,
    ),
  });
  options.onChange();
  return round;
}
