// A disk with too little room for a copy of the code and its packages: the
// factory waits, every card with it, and carries on by itself once there is
// room. It is a pause, not a stuck card: nothing is wrong with the card, and
// what is done so far is kept. The card says why once; the minutes that
// follow, while the disk is still short, add nothing to its thread.

import { ENOUGH_ROOM_BYTES, gigabytes } from "../../../disk-room.ts";
import { ownerSpokeAfter } from "./decide.ts";
import { type PauseReason, readNote, reasonOf } from "./protocol.ts";
import { clockOf, Paused } from "./usage-limit.ts";

// How long the factory waits before it looks at the disk again.
export const DISK_WAIT_MS = 10 * 60_000;

// The card waits (in To do, when it is not taken yet) while the disk has too
// little room for its copy and packages.
export async function waitForRoom(tools: {
  room?: () => Promise<number | null>;
  now?: () => Date;
  card: { thread: readonly { body: string }[] };
}): Promise<void> {
  const free = await tools.room?.();
  if (free === null || free === undefined) return;
  throw diskFullPause(free, tools.now?.() ?? new Date(), tools.card.thread);
}

export function diskFullPause(
  free: number,
  now: Date,
  thread: readonly { body: string }[] = [],
): Paused {
  const until = new Date(now.getTime() + DISK_WAIT_MS);
  const left = gigabytes(free);
  const pause = new Paused(
    until,
    [
      `Waiting for room on the disk: ${left} is free, and Kobble needs ${gigabytes(ENOUGH_ROOM_BYTES)} to make a copy of the code and install its packages.`,
      "It tidied the copies nobody uses and there is still too little.",
      `The factory carries on with this card by itself once there is room, looking again at about ${clockOf(until)}; what is done so far is kept.`,
      "Nothing to do; emptying the trash or deleting what you no longer need makes room sooner.",
    ].join(" "),
    false,
    `there is not enough room on the disk (${left} is free)`,
    "disk-full",
  );
  pause.quiet = saidAlready(thread, "disk-full");
  return pause;
}

// Whether the card's last word from the factory is this wait and the owner
// has not written since.
export function saidAlready(
  thread: readonly { body: string }[],
  reason: PauseReason,
): boolean {
  const last = thread.findLast((m) => readNote(m.body) !== null);
  return (
    last !== undefined &&
    readNote(last.body) === "paused" &&
    reasonOf(last.body) === reason &&
    !ownerSpokeAfter(thread, ["paused"])
  );
}
