// Trying again by itself, the one place for every step: a failure that is no
// question (a program ended, something did not start, an error) waits a
// little and is tried again; the same thing a third time asks a person.
// (A full disk, no internet and the AI's or GitHub's limits are pauses of
// their own, without a count.)

import { type Note, readNote, reasonOf } from "./protocol.ts";
import { Paused, clockOf } from "./usage-limit.ts";

// How long before the second and the third try.
export const RETRY_WAITS_MS = [60_000, 5 * 60_000];

const whatFailed = (why: string) => why.split("\n")[0]?.slice(0, 200) ?? "";

// What the factory says while it works on: none of it ends the count.
const ON_THE_WAY: readonly (Note | null)[] = [
  "paused",
  "progress",
  "started",
  "moved-back",
  "not-started",
];

// How often the card has waited for this since anything else was said on it.
function triesBefore(
  thread: readonly { body: string }[],
  what: string,
): number {
  let tries = 0;
  for (const message of thread.toReversed()) {
    const note = readNote(message.body);
    if (!ON_THE_WAY.includes(note)) break;
    if (reasonOf(message.body) === "try-again" && message.body.includes(what))
      tries += 1;
  }
  return tries;
}

// The pause before the next try; null when it has been tried often enough.
export function tryAgain(
  thread: readonly { body: string }[],
  why: string,
  now: Date,
): Paused | null {
  const what = whatFailed(why);
  const wait = RETRY_WAITS_MS[triesBefore(thread, what)];
  if (wait === undefined) return null;
  const until = new Date(now.getTime() + wait);
  return new Paused(
    until,
    `Something went wrong: ${what}\n\nKobble tries again by itself at about ${clockOf(until)}. The work so far is saved.`,
    true,
    "something went wrong",
    "try-again",
  );
}
