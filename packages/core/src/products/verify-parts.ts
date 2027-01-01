// A product's check (`commands.verify`) is one command, or a list of named
// parts that run side by side. This is the one runner of the parts, used by
// the factory's checks, `software-factory verify` and the hook before a push.

import { availableParallelism } from "node:os";

import { z } from "zod";

// The rest of what runs a product's checks: the cores they share and the
// tests near a change.
export { coresFolder, holdCheck, sharedWorkers, takeCore } from "./cores.ts";
export { coreShare, coreSlots } from "./cores.ts";
export { firstGoing, GOES_FIRST, holdFirst, whenHeldBack } from "./cores.ts";
export { availableMemory, macAvailable } from "./free-memory.ts";
export { isTestFile, nearTests, type Tree } from "./near-tests.ts";
export { productReads, type Read, readOf } from "./product-reads.ts";

const partSchema = z.object({
  // What people call it in a result ("lint").
  name: z.string().min(1),
  command: z.string().min(1),
  // The part that has to run first, by its name: one listed earlier.
  after: z.string().min(1).optional(),
});

export type VerifyPart = z.infer<typeof partSchema>;
export type Verify = string | VerifyPart[];

export const verifySchema = z.union([
  z.string().min(1),
  z
    .array(partSchema)
    .min(1)
    .superRefine((parts, context) => {
      const seen = new Set<string>();
      for (const part of parts) {
        if (seen.has(part.name))
          context.addIssue(`two parts are called "${part.name}"`);
        if (part.after !== undefined && !seen.has(part.after))
          context.addIssue(
            `"${part.name}" comes after "${part.after}", which is no earlier part`,
          );
        seen.add(part.name);
      }
    }),
]);

// The check as one line of words, for a page or a message.
export function commandWords(verify: Verify): string {
  return typeof verify === "string"
    ? verify
    : verify.map((part) => part.command).join(" && ");
}

const MOST_AT_ONCE = 4;

// How many parts run at once: half the cores, at most four, as other cards
// are built and checked beside this one and the tests start programs of
// their own.
export function partsAtOnce(cores = availableParallelism()): number {
  return Math.max(1, Math.min(MOST_AT_ONCE, Math.floor(cores / 2)));
}

// Every part, side by side, each starting once the one it comes after has
// ended (red or not: one round of fixing sees everything). The answers are in
// the parts' order.
export async function runParts<P extends { name: string; after?: string }, R>(
  parts: P[],
  runOne: (part: P) => Promise<R>,
  atOnce = partsAtOnce(),
): Promise<R[]> {
  const waiting = [...parts];
  const done = new Set<string>();
  const running = new Set<Promise<void>>();
  const answers = new Map<P, R>();
  const names = new Set(parts.map((part) => part.name));
  const ready = (part: P) =>
    part.after === undefined || done.has(part.after) || !names.has(part.after);
  while (waiting.length > 0 || running.size > 0) {
    const at = running.size < atOnce ? waiting.findIndex(ready) : -1;
    const [part] = at === -1 ? [] : waiting.splice(at, 1);
    if (!part) {
      await Promise.race(running);
      continue;
    }
    const one: Promise<void> = runOne(part).then((answer) => {
      answers.set(part, answer);
      done.add(part.name);
      running.delete(one);
    });
    running.add(one);
  }
  return parts.map((part) => answers.get(part) as R);
}
