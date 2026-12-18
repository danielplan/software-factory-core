// What Sieve says after it tried a bug out (guide try-out.md), read into the
// result the signal shows (try-out.ts in the core): Seen, Not seen or Could
// not try. An answer that cannot be read is "could not try", never "not
// seen": the team must not read a failure as "it works".

import { copyFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import {
  TRY_OUT_OTHERS,
  TRY_OUT_PICTURES,
  type TryOut,
  tryOutShots,
} from "@software-factory/core";
import { z } from "zod";

import { numbered } from "./try-out-card.ts";

const line = z.string().trim().min(1);
const lines = z.array(line).catch([]).default([]);
const words = z.string().trim().catch("").default("");

const saidSchema = z.object({
  result: z.enum(["seen", "not-seen", "could-not"]),
  steps: lines,
  happened: words,
  expected: words,
  cause: words,
  file: line.nullable().catch(null).default(null),
  pictures: z.array(z.string()).catch([]).default([]),
  tried: lines,
  needs: words,
  why: words,
  others: z
    .array(
      z.object({
        title: line.max(120),
        steps: lines,
        happened: words,
        expected: words,
      }),
    )
    .catch([])
    .default([]),
});

export const COULD_NOT_READ =
  "Sieve's answer after trying it out could not be read, so nothing is shown as seen or not seen. Try again.";

// The JSON in what Sieve said, or null.
function jsonIn(said: string): unknown {
  try {
    return JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1));
  } catch {
    return null;
  }
}

// The result as the signal keeps it, without its pictures yet (`pictures` is
// what Sieve named; `kept` below chooses the ones that exist). A result that
// says too little to be one is a "could not try".
export function resultOf(said: string, at: string): TryOut {
  const read = saidSchema.safeParse(jsonIn(said));
  const base = { at, pictures: [] as string[] };
  if (!read.success) return couldNot(COULD_NOT_READ, at);
  const one = read.data;
  const others = one.others.slice(0, TRY_OUT_OTHERS).map((other, index) => ({
    id: `O-${String(index + 1)}`,
    ...other,
    added: false,
  }));
  const common = { ...base, others, pictures: one.pictures };
  if (one.result === "could-not")
    return couldNot(one.why || COULD_NOT_READ, at);
  if (one.result === "seen") {
    if (one.steps.length === 0 || !one.happened) {
      return couldNot(COULD_NOT_READ, at);
    }
    return fill({
      ...common,
      state: "seen",
      steps: one.steps,
      happened: one.happened,
      expected: one.expected,
      cause: one.cause,
      file: one.file,
    });
  }
  if (one.tried.length === 0) return couldNot(COULD_NOT_READ, at);
  return fill({
    ...common,
    state: "not-seen",
    tried: one.tried,
    needs: one.needs,
  });
}

// A result with what it does not use left empty.
function fill(
  part: Pick<TryOut, "state" | "at" | "pictures" | "others"> & Partial<TryOut>,
): TryOut {
  return {
    steps: [],
    happened: "",
    expected: "",
    cause: "",
    file: null,
    tried: [],
    needs: "",
    why: "",
    ...part,
  };
}

export function couldNot(why: string, at: string): TryOut {
  return fill({ state: "could-not", at, why, pictures: [], others: [] });
}

// A try-out that is waiting its turn or at work.
export function progressOf(state: "waiting" | "running", at: string): TryOut {
  return fill({ state, at, pictures: [], others: [] });
}

// A bug Sieve found on the way, as the signal it becomes when added.
export function otherText(other: TryOut["others"][number]): string {
  const steps = numbered(other.steps);
  return [
    other.title,
    other.happened && `What happens: ${other.happened}`,
    other.expected && `What should happen: ${other.expected}`,
    steps.length > 0 && `Steps: ${steps.join(" ")}`,
    "Found by Sieve while it tried another bug out.",
  ]
    .filter(Boolean)
    .join("\n");
}

const PICTURE = /^[\w-]+\.(png|jpe?g)$/;

// The pictures Sieve named that are really in the copy's screenshot folder,
// at most TRY_OUT_PICTURES, moved to the thing's folder (the ones of an
// earlier try-out go first).
export function keepPictures(
  result: TryOut,
  from: string,
  root: string,
  group: string,
): TryOut {
  const to = tryOutShots(root, group);
  for (const old of readdirSync(to)) rmSync(join(to, old), { force: true });
  const kept = [...new Set(result.pictures)]
    .filter((name) => PICTURE.test(name) && existsSync(join(from, name)))
    .slice(0, TRY_OUT_PICTURES);
  for (const name of kept) copyFileSync(join(from, name), join(to, name));
  return { ...result, pictures: kept };
}
