// How much room the disk must have before Kobble makes a copy of a project's
// code or installs packages, in one place: builds (the builder's cards),
// prototypes, the upgrade's copy, and the tidying that gives room back all
// read it here. A copy with its packages is a gigabyte or more, and a full
// disk breaks the whole computer, not only Kobble.

import { existsSync, readFileSync, statfsSync } from "node:fs";
import { dirname } from "node:path";

// Below this much free space nothing new is made before old copies are
// tidied, and unused copies go without waiting.
export const ENOUGH_ROOM_BYTES = 10 * 1024 ** 3;

// The free space on the disk a folder is on (a folder not made yet: the
// first one above it that is there); unlimited when the disk cannot say.
// The tests give one figure of their own (KOBBLE_FREE_BYTES,
// scripts/test-setup.mjs), so they pass on a computer with a full disk. A
// demo of Kobble gives it in a file (KOBBLE_FREE_BYTES_FILE, while that file
// is there), to pretend a full disk (scripts/demo-case/pretend.ts).
export const freeOn =
  (folder: string): (() => number) =>
  (): number => {
    const given = pretended() ?? process.env.KOBBLE_FREE_BYTES;
    if (given) return Number(given);
    for (let at = folder; ; at = dirname(at)) {
      try {
        const disk = statfsSync(at);
        return disk.bavail * disk.bsize;
      } catch {
        if (dirname(at) === at) return Number.POSITIVE_INFINITY;
      }
    }
  };

function pretended(): string | undefined {
  const file = process.env.KOBBLE_FREE_BYTES_FILE;
  return file && existsSync(file) ? readFileSync(file, "utf8") : undefined;
}

export function gigabytes(bytes: number): string {
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

// What is free after looking: null when there is room (after tidying first
// when there was not), else how many bytes are free.
export async function shortOfRoom(options: {
  // A folder on the disk that matters.
  folder: string;
  // Gives room back (old copies); asked once, only when there is too little.
  tidy: () => Promise<unknown>;
  // Free space; the disk's own unless the tests give theirs.
  free?: () => number;
}): Promise<number | null> {
  const free = options.free ?? freeOn(options.folder);
  if (free() >= ENOUGH_ROOM_BYTES) return null;
  await options.tidy().catch(() => undefined);
  const left = free();
  return left >= ENOUGH_ROOM_BYTES ? null : left;
}

// What a person is told when there is not enough room, in plain words.
export function roomProblem(free: number): string {
  return `there is not enough room on the disk: ${gigabytes(free)} is free, and Kobble needs ${gigabytes(ENOUGH_ROOM_BYTES)} to make a copy of the code and install its packages. It has tidied the copies nobody uses; more room comes from emptying the trash or deleting what you no longer need.`;
}
