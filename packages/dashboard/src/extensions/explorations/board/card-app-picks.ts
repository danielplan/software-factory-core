// What a card that runs the app shows: the address picked, and the version
// its "version before" goes back to. Plain rules, so they are checked.

import type { AppCard } from "../running.ts";

type Address = NonNullable<AppCard["moments"]>[number];
type Version = NonNullable<AppCard["history"]>[number];

// Where the frame opens: the address of the name picked, else the first.
export function shownAt(
  addresses: readonly Address[],
  picked: string | null,
): string | undefined {
  const found = addresses.find((one) => one.name === picked) ?? addresses[0];
  return found?.opens;
}

// The commit before the one that runs now: the one before the version it was
// made from (itself, or the one it went back to); none for the first.
export function commitBefore(history: readonly Version[]): string | null {
  const made = history.filter((one) => one.commit);
  const now = made.at(-1);
  if (!now) return null;
  const at = now.from
    ? made.findIndex((one) => one.commit === now.from)
    : made.length - 1;
  return made[at - 1]?.commit ?? null;
}
