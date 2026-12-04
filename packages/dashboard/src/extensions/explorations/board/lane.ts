// A prototype on the board as one lane of ideas (ideas.ts, decision 0037):
// the ideas the team went on from, left to right, each a small picture
// with its changes; then the ideas live now: one running box, or the
// ideas compared side by side, one row each, each running, the lane
// forking into them. A long path folds its oldest ideas into a stub.
// Plain rules, so they are checked; where things go is lane-size.ts.

import {
  historyOf,
  type HistoryRow,
  type Made,
  pictureOf,
} from "./history-rows.ts";
import { type Idea, ideasOf, newestOf } from "./ideas.ts";

export type LaneBox = {
  id: string;
  // Its idea (none for a prototype not made yet).
  idea: Idea | null;
  // The variant it shows ("" while there is one way).
  variant: string;
  picture: string | null;
  lane: number;
  col: number;
  // Live now: it runs, with Open and the phone.
  live: boolean;
};

export type Lane = {
  boxes: LaneBox[];
  // From a box (or the stub of the folded ideas, "stub") into a box.
  lines: { from: string; to: string }[];
  // The ideas folded into the stub, oldest first.
  folded: Idea[];
  // The box the choice's arrow meets: the idea the lane forks from.
  fork: string | null;
  // The ideas compared now, by variant (none while there is one).
  variants: string[];
};

// The most ideas on the path shown; the older ones fold into the stub.
export const MOST_ON_PATH = 4;

type Place = { lane: number; col: number; live: boolean };

export function laneOf(made: Made, exploration: string): Lane {
  const history = historyOf(made, exploration).reverse();
  const { path, now } = ideasOf(history);
  if (now.length === 0) return firstOnly(made);
  const folds = path.length > MOST_ON_PATH;
  const shown = folds ? path.slice(-(MOST_ON_PATH - 1)) : path;
  const start = folds ? 1 : 0;
  const box = (idea: Idea, at: Place): LaneBox => {
    const newest = newestOf(idea);
    return {
      id: idea.id,
      idea,
      variant: now.length > 1 || !at.live ? idea.key : "",
      picture:
        pictureOf(exploration, made.key, newest.version, idea.key) ??
        newest.picture,
      ...at,
    };
  };
  const before = shown.map((idea, at) =>
    box(idea, { lane: 0, col: start + at, live: false }),
  );
  const col = start + shown.length;
  const live = now.map((idea, lane) => box(idea, { lane, col, live: true }));
  const last = before.at(-1)?.id ?? (folds ? "stub" : null);
  const chain = [...(folds ? ["stub"] : []), ...before.map((one) => one.id)];
  const lines = [
    ...chain.slice(1).map((to, at) => ({ from: chain[at] ?? "", to })),
    ...(last ? live.map((one) => ({ from: last, to: one.id })) : []),
  ];
  return {
    boxes: [...before, ...live],
    lines,
    folded: folds ? path.slice(0, path.length - shown.length) : [],
    fork: now.length > 1 ? last : null,
    variants: now.length > 1 ? now.map((one) => one.key) : [],
  };
}

// A prototype not made yet: its one box, or one a variant.
function firstOnly(made: Made): Lane {
  const variants = (made.variants ?? []).map((one) => one.key);
  const live = variants.length > 1 ? variants : [""];
  return {
    boxes: live.map((variant, lane) => ({
      id: `:${variant}`,
      idea: null,
      variant,
      picture: null,
      lane,
      col: 0,
      live: true,
    })),
    lines: [],
    folded: [],
    fork: null,
    variants: variants.length > 1 ? variants : [],
  };
}

// The versions of some ideas, newest first: an idea's changes, or the
// stub's list of the folded ones.
export function rowsOf(ideas: Idea[]): HistoryRow[] {
  return ideas.flatMap((idea) => idea.rows).reverse();
}
