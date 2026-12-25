// Sieve writes down what a signal (a thing on the Signals page) is, from its
// evidence (guide describe-signal.md): its title, a short description, a
// longer one as free text, and what type it is. Run for the things a round
// touched only, one call each, and again for a thing every time it gets new
// quotes. The quotes stay the truth and are never rewritten; the words
// written here are, so a description that drifted is written again from them.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, KobbleSignal, PersonaTest } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { type Sorted, type SortGroup, signalText } from "./sort.ts";
import { withWords } from "./sorter-helpers.ts";

const TIME_LIMIT_MS = 4 * 60_000;
// How many things Sieve writes the words of at once.
const WORDS_AT_ONCE = 3;

const describedSchema = z.object({
  title: z.string().trim().min(1).max(120),
  about: z.string().trim().min(1).max(300),
  detail: z.string().trim().min(1),
  type: z.enum(["bug", "wish", "request", "feedback"]).catch("feedback"),
});

// Each of the items, at most `size` at once.
async function inBatches<T>(
  items: T[],
  size: number,
  each: (item: T) => Promise<void>,
): Promise<void> {
  for (let at = 0; at < items.length; at += size)
    await Promise.all(items.slice(at, at + size).map(each));
}

// What the words of a thing are made of: its evidence and the words it has.
export type Described = {
  group: Pick<SortGroup, "title" | "about" | "detail" | "type" | "topic">;
  evidence: { signal: KobbleSignal; test: PersonaTest | null }[];
};

export type Words = Pick<SortGroup, "title" | "about" | "detail" | "type">;

function promptOf({ group, evidence }: Described): string {
  const now = group.about
    ? `The words it has now (rewrite them from the evidence, do not just copy them):\nTitle: ${group.title}\nShort: ${group.about}\nLonger: ${group.detail}\nType: ${group.type}`
    : `Sieve's first title for it: ${group.title}`;
  return [
    `The topic it sits in: ${group.topic ?? "Not sorted yet"}`,
    now,
    `Its evidence, word for word:\n\n${evidence
      .map(({ signal, test }) => signalText(signal, test))
      .join("\n\n")}`,
  ].join("\n\n");
}

export function wordsOf(said: string): Words {
  try {
    const parsed = describedSchema.parse(
      JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)),
    );
    return {
      ...parsed,
      type: parsed.type === "request" ? "wish" : parsed.type,
    };
  } catch {
    throw new Refused("Sieve's description could not be read.");
  }
}

export async function describe(
  options: { claude: Claude; project: string },
  what: Described,
): Promise<Words> {
  const result = await options.claude.run({
    agent: "sorter",
    cwd: options.project,
    prompt: promptOf(what),
    readOnly: true,
    tools: [],
    deny: ["Read(**/.env*)"],
    instructions: readFileSync(
      join(guidesFolder, "describe-signal.md"),
      "utf8",
    ),
    session: { id: randomUUID(), resume: false },
    once: true,
    timeLimitMs: TIME_LIMIT_MS,
    onActivity: () => {},
  });
  if (!result.ok)
    throw new Refused(
      `Sieve could not describe it: ${result.error ?? "no reason given"}.`,
    );
  return wordsOf(result.text);
}

// The words of each thing this round touched (a new one, or one that got
// signals), written from all its evidence; the others are left as they are.
// A thing Sieve could not describe keeps the words it had. `planned` is
// changed in place.
export async function describeTouched(
  options: { claude: Claude; project: string },
  planned: SortGroup[],
  sorted: Sorted,
  evidenceOf: (signal: KobbleSignal) => Described["evidence"][number],
  all: KobbleSignal[],
): Promise<void> {
  const touched = new Set([
    ...sorted.groups.map((one) => one.id),
    ...sorted.joins.keys(),
  ]);
  const byId = new Map(all.map((one) => [one.id, one]));
  await inBatches(
    // A ticket a person changed keeps their words.
    planned.filter((one) => touched.has(one.id) && !one.ticket?.theirs),
    WORDS_AT_ONCE,
    async (group) => {
      const evidence = group.signals.flatMap((id) => {
        const signal = byId.get(id);
        return signal ? [evidenceOf(signal)] : [];
      });
      try {
        const words = await describe(options, { group, evidence });
        const index = planned.findIndex((one) => one.id === group.id);
        planned[index] = withWords(group, words);
      } catch {
        // Keeps its words.
      }
    },
  );
}
