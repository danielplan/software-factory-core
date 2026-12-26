// The version a running app shows and the steps beside it: one step back,
// and after it the version that was come from. Going back is a new version on
// top (go-back), so the number is that of the version gone back to.

import type { AppCard } from "../running.ts";

type Version = NonNullable<AppCard["history"]>[number];

export type Versions = {
  number: number;
  // The commit one step back, none on the first.
  back: string | null;
  // The commit gone back from, when it is newer than the one shown.
  forward: string | null;
};

export function versionsOf(history: readonly Version[]): Versions {
  const made = history.filter((one) => one.commit);
  // The place (from 0) of what the entry at `at` shows.
  const shownBy = (at: number): number => {
    const from = made[at]?.from;
    if (!from) return at;
    const of = made.findIndex((one) => one.commit === from);
    return of >= 0 && of < at ? shownBy(of) : at;
  };
  const last = made.length - 1;
  if (last < 0) return { number: 1, back: null, forward: null };
  const shown = shownBy(last);
  const cameFrom =
    made[last]?.from && last > 0 && shownBy(last - 1) > shown
      ? (made[last - 1]?.commit ?? null)
      : null;
  return {
    number: shown + 1,
    back: made[shown - 1]?.commit ?? null,
    forward: cameFrom,
  };
}
