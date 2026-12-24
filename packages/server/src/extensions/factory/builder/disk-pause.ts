// A disk with too little room for a card's copy, its packages and its
// checks: the factory waits, every card with it, and carries on by itself
// once there is room. It is a pause, not a stuck card: nothing is wrong with
// the card, and what is done so far is kept. The card says why once; the
// minutes that follow, while the disk is still short, add nothing to its
// thread.

import { ENOUGH_ROOM_BYTES, gigabytes } from "../../../disk-room.ts";
import { ownerSpokeAfter } from "./decide.ts";
import { type PauseReason, readNote, reasonOf } from "./protocol.ts";
import { clockOf, Paused } from "./usage-limit.ts";

// How long the factory waits before it looks at the disk again.
export const DISK_WAIT_MS = 10 * 60_000;

// What looking at the disk needs.
export type Disk = {
  // The free bytes when there is too little room, after tidying; null: there
  // is room.
  room?: () => Promise<number | null>;
  // Whether there is too little room this moment, before any tidying.
  full?: () => boolean;
  now?: () => Date;
  card?: { thread?: readonly { body: string }[] };
};

// How often work that failed on a full disk is run again within one job.
const DISK_RERUNS = 2;

// The card waits (in To do, when it is not taken yet) while the disk has too
// little room.
export async function waitForRoom(tools: Disk): Promise<void> {
  const free = await tools.room?.();
  if (free === null || free === undefined) return;
  throw diskFullPause(free, tools.now?.() ?? new Date(), tools.card?.thread);
}

// Runs checks with room on the disk: waits first while there is too little. A
// failure with the disk full by then does not count: the work runs again once
// there is room. `wait` is how to wait: the card's pause, unless the job has
// to wait itself (merge-on-green.ts).
export async function withRoom<T>(
  disk: Disk,
  work: () => Promise<T>,
  failed: (result: T) => boolean,
  wait: (disk: Disk) => Promise<void> = waitForRoom,
): Promise<T> {
  await wait(disk);
  for (let n = 0; n < DISK_RERUNS; n++) {
    try {
      const result = await work();
      if (!failed(result) || !disk.full?.()) return result;
    } catch (error) {
      if (error instanceof Paused || !disk.full?.()) throw error;
    }
    await wait(disk);
  }
  return await work();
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
      `Waiting for room on the disk: ${left} is free, and Kobble needs ${gigabytes(ENOUGH_ROOM_BYTES)} to carry on: to copy the code, install its packages and run its checks.`,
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
