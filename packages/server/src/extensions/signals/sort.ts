// Sieve's run when the team presses Go through them: it reads the new
// signals (guide sorter.md), read-only, and says what one change answers
// together and what to do with each thing: hand it off (clear enough to
// build; to an open card when it is the same thing), explore it first
// (more than one good answer: it names the open question), or keep it for
// later. It only suggests; a person decides on the Signals page
// (decisions 0051, 0052).

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type {
  Claude,
  Exploration,
  KobbleSignal,
  KobbleStore,
  PersonaTest,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { momentOf } from "./fix-plan.ts";

// What Sieve made of them, as the store keeps it.
export type Sorting = ReturnType<KobbleStore["sorting"]>;
export type SortGroup = Sorting["groups"][number];

const TIME_LIMIT_MS = 6 * 60_000;
// How many handled signals Sieve is shown, the last first.
const HANDLED_SHOWN = 40;

const answerSchema = z.object({
  things: z.array(
    z.object({
      title: z.string().trim().min(1).max(120),
      why: z.string().trim().min(1),
      signals: z.array(z.string().trim().min(1)).min(1),
      kind: z.enum(["handoff", "explore", "later"]),
      card: z.number().int().positive().nullable().catch(null),
      exploration: z.string().trim().min(1).nullable().catch(null),
    }),
  ),
});

// An open card on the board: its number and title.
export type OpenCard = { number: number; title: string };

export type SortInput = {
  signals: { signal: KobbleSignal; test: PersonaTest | null }[];
  explorations: Pick<Exploration, "id" | "title">[];
  cards: OpenCard[];
  handled: KobbleSignal[];
};

function signalText(signal: KobbleSignal, test: PersonaTest | null): string {
  const from = [signal.source, signal.persona].filter(Boolean).join(", ");
  return [
    `${signal.id} (${signal.type}, from ${from}): ${signal.text}`,
    momentOf(signal, test),
  ]
    .filter(Boolean)
    .join("\n");
}

const listed = (lines: string[]) => (lines.length ? lines.join("\n") : "none");

function promptOf(input: SortInput): string {
  const signals = input.signals.map(({ signal, test }) =>
    signalText(signal, test),
  );
  const handled = input.handled.map((one) => {
    const where = one.to ? [one.status, `(${one.to})`] : [one.status];
    return `${where.join(" ")}: ${one.text}`;
  });
  const cards = input.cards.map(
    (one) => `#${String(one.number)}: ${one.title}`,
  );
  const open = input.explorations.map((one) => `${one.id}: ${one.title}`);
  return [
    `The new signals:\n\n${signals.join("\n\n")}`,
    `The open cards on the board:\n${listed(cards)}`,
    `The open explorations:\n${listed(open)}`,
    `Signals handled before, the last first:\n${listed(handled)}`,
  ].join("\n\n");
}

function parsed(said: string): z.infer<typeof answerSchema> {
  try {
    return answerSchema.parse(
      JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)),
    );
  } catch {
    throw new Refused("Sieve's answer could not be read. Try again.");
  }
}

// Sieve's things, checked: each new signal in one thing at most, signals
// it was not given left out, a card or exploration it was not given
// dropped, and the things numbered in Sieve's order.
export function groupsOf(said: string, input: SortInput): SortGroup[] {
  const given = new Set(input.signals.map(({ signal }) => signal.id));
  const cards = new Set(input.cards.map((one) => one.number));
  const open = new Set(input.explorations.map((one) => one.id));
  const taken = new Set<string>();
  const groups: SortGroup[] = [];
  for (const thing of parsed(said).things) {
    const signals = thing.signals.filter(
      (id) => given.has(id) && !taken.has(id),
    );
    if (signals.length === 0) continue;
    signals.forEach((id) => taken.add(id));
    groups.push({
      id: `G-${String(groups.length + 1)}`,
      title: thing.title,
      why: thing.why,
      signals,
      kind: thing.kind,
      card:
        thing.kind === "handoff" && thing.card && cards.has(thing.card)
          ? thing.card
          : null,
      exploration:
        thing.kind === "explore" &&
        thing.exploration &&
        open.has(thing.exploration)
          ? thing.exploration
          : null,
      plan: null,
      moved: false,
    });
  }
  return groups;
}

export async function askSieve(
  options: { claude: Claude; project: string },
  input: SortInput,
): Promise<SortGroup[]> {
  const result = await options.claude.run({
    cwd: options.project,
    prompt: promptOf(input),
    readOnly: true,
    tools: ["Read", "Grep", "Glob"],
    deny: ["Read(**/.env*)"],
    instructions: readFileSync(join(guidesFolder, "sorter.md"), "utf8"),
    session: { id: randomUUID(), resume: false },
    once: true,
    timeLimitMs: TIME_LIMIT_MS,
    onActivity: () => {},
  });
  if (!result.ok)
    throw new Refused(
      `Sieve could not go through them: ${result.error ?? "no reason given"}.`,
    );
  return groupsOf(result.text, input);
}

// The signals handled before, the last first, as Sieve is shown them.
export function handledOf(all: KobbleSignal[]): KobbleSignal[] {
  return all
    .filter((one) => one.status !== "new")
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, HANDLED_SHOWN);
}
