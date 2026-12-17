// What a signal shows of Sieve's try-out, worked out apart from the
// components so it is checked on its own: which button a bug has (Try it
// out, Try again or Stop), the small hint on its row, and where a picture
// is shown from.

import type { SortGroup } from "@/api/schemas/signals";

type TryOut = NonNullable<SortGroup["tryOut"]>;

// A try-out that is not over: waiting its turn or at work.
export const isTrying = (tryOut: SortGroup["tryOut"]): boolean =>
  tryOut?.state === "waiting" || tryOut?.state === "running";

// The button on a bug's row: Try it out (none yet), Try again (it has a
// result) or Stop (it is waiting or at work). Wishes and feedback have none.
export type TryOutButton = {
  words: "tryIt" | "tryAgain" | "stop";
  route: "tryout" | "tryout/stop";
};

export function tryOutButton(group: SortGroup): TryOutButton | null {
  if (group.type !== "bug") return null;
  if (isTrying(group.tryOut)) return { words: "stop", route: "tryout/stop" };
  return { words: group.tryOut ? "tryAgain" : "tryIt", route: "tryout" };
}

// The hint under a row's title: one word of its own for each state, so
// "Could not try" is never read as "Not seen".
export type TryOutHint =
  "waiting" | "running" | "seen" | "notSeen" | "couldNot";

const HINTS: Record<TryOut["state"], TryOutHint> = {
  waiting: "waiting",
  running: "running",
  seen: "seen",
  "not-seen": "notSeen",
  "could-not": "couldNot",
};

export const tryOutHint = (tryOut: SortGroup["tryOut"]): TryOutHint | null =>
  tryOut ? HINTS[tryOut.state] : null;

// Where a picture of a try-out is shown from: the server keeps it with the
// thing, beside the signals.
export const tryOutPictureSrc = (group: string, name: string): string =>
  `/api/kobble/signals/tryout/shot?group=${encodeURIComponent(group)}&name=${encodeURIComponent(name)}`;
