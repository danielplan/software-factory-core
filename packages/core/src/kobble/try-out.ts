// What Sieve found when it tried a bug out itself (decision: Sieve tries a
// new bug out): kept on the thing (sort-schemas.ts) beside its quotes, which
// stay as they were. One of three results in plain words, or the line that it
// waits its turn or is at work.
//
// - seen: the steps, what happened, what should happen, the likely cause with
//   its file, and pictures (file names in the thing's folder).
// - not-seen: what it tried, and what it would need to know.
// - could-not: why it could not try (the product did not start, no account).
//   Never read as "not seen".

import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

const text = z.string().trim().min(1);
const time = z.iso.datetime({ offset: true });

export const TRY_OUT_STATES = [
  "waiting",
  "running",
  "seen",
  "not-seen",
  "could-not",
] as const;

// How many pictures one result keeps, and how many other bugs it lists.
export const TRY_OUT_PICTURES = 4;
export const TRY_OUT_OTHERS = 8;

// A bug found on the way: listed under the result as found by Sieve. It
// becomes a signal of its own only when the team adds it (`added`).
const otherSchema = z.strictObject({
  id: text.regex(/^O-\d+$/, "an other bug's id is O- and a number"),
  title: text.max(120),
  steps: z.array(text).default([]),
  happened: z.string().trim().default(""),
  expected: z.string().trim().default(""),
  added: z.boolean().default(false),
});

export const tryOutSchema = z.strictObject({
  state: z.enum(TRY_OUT_STATES),
  // When it was asked for (waiting), started (running) or ended.
  at: time,
  // Seen: how to see it again, what happened, what should, and the likely
  // cause with the file it is in.
  steps: z.array(text).default([]),
  happened: z.string().trim().default(""),
  expected: z.string().trim().default(""),
  cause: z.string().trim().default(""),
  file: text.nullable().default(null),
  // Not seen: what it tried, and what it would need to know.
  tried: z.array(text).default([]),
  needs: z.string().trim().default(""),
  // Could not try: why, in plain words.
  why: z.string().trim().default(""),
  // File names of the pictures, in the thing's folder (store.tryOutShots).
  pictures: z.array(z.string().regex(/^[\w-]+\.(png|jpe?g)$/)).default([]),
  others: z.array(otherSchema).default([]),
});

export type TryOut = z.infer<typeof tryOutSchema>;
export type TryOutOther = TryOut["others"][number];
export type TryOutState = TryOut["state"];

// A try-out that is not over: waiting its turn or at work.
export const tryingOut = (tryOut: TryOut | null | undefined): boolean =>
  tryOut?.state === "waiting" || tryOut?.state === "running";

// Where the pictures of a thing's try-out are kept: beside the signals, on
// this computer (kobble/signals/ is out of git). `root` is the store's.
export function tryOutShots(root: string, group: string): string {
  if (!/^G-\d+$/.test(group))
    throw new Error(`“${group}” cannot name a thing.`);
  const folder = join(root, "signals", "tryouts", group);
  mkdirSync(folder, { recursive: true });
  return folder;
}

// One of those pictures; none when there is no such file.
export function tryOutShotFile(
  root: string,
  group: string,
  name: string,
): string | null {
  if (!/^G-\d+$/.test(group) || !/^[\w-]+\.(png|jpe?g)$/.test(name))
    return null;
  const file = join(root, "signals", "tryouts", group, name);
  return existsSync(file) ? file : null;
}
