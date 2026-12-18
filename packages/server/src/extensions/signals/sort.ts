// Sieve's run when the team presses Go through them: it reads the new
// signals (guide sorter.md), read-only, and files them: each into a signal
// (a thing one change answers together) already there or a new one, of what
// type (a bug, a wish, feedback) and about which part of the product, and
// each new signal into a topic (only a name) already there or a new one.
// The type decides the way on: only a bug is handed off (to an open card
// when it is the same thing); the rest is explored first. The words of each
// signal touched are written afterwards (describe.ts). It may also propose
// to merge two signals, split one or give it another name, and says when the
// team dismissed the same thing before. It only suggests; a person decides
// on the Signals page (decisions 0051, 0052): a proposal changes nothing
// until the team says Yes.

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

const proposalSaid = z.object({
  act: z.enum(["merge", "split", "rename"]),
  with: z.string().trim().min(1).nullable().catch(null).default(null),
  signals: z.array(z.string().trim().min(1)).catch([]).default([]),
  title: z.string().trim().min(1).max(120).nullable().catch(null).default(null),
  why: z.string().trim().min(1),
});

const answerSchema = z.object({
  things: z.array(
    z.object({
      title: z.string().trim().min(1).max(120),
      why: z.string().trim().min(1),
      signals: z.array(z.string().trim().min(1)).min(1),
      // The type decides the way on (only a bug is handed off); a "kind"
      // from an older answer is not read.
      type: z
        .enum(["bug", "wish", "request", "feedback"])
        .catch("feedback")
        .default("feedback"),
      area: z
        .string()
        .trim()
        .min(1)
        .max(60)
        .nullable()
        .catch(null)
        .default(null),
      // A new thing: the topic it sits in, one already there or a new name.
      topic: z
        .string()
        .trim()
        .min(1)
        .max(60)
        .nullable()
        .catch(null)
        .default(null),
      proposals: z.array(proposalSaid).catch([]).default([]),
      // The thing the team dismissed before that this is (D-1, D-2 …).
      again: z.string().trim().min(1).nullable().catch(null).default(null),
      card: z.number().int().positive().nullable().catch(null),
      exploration: z.string().trim().min(1).nullable().catch(null),
      // Going through new ones: the thing already there it belongs to, or
      // the one it comes before.
      joins: z.string().trim().min(1).nullable().catch(null).default(null),
      before: z.string().trim().min(1).nullable().catch(null).default(null),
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
  // What the team dismissed before (the last first), with when.
  dismissed: { title: string; at: string }[];
  // The things already on the page, when it goes through new ones after
  // the first time.
  things: Pick<SortGroup, "id" | "title" | "type" | "topic">[];
};

export function signalText(
  signal: KobbleSignal,
  test: PersonaTest | null,
): string {
  const from = [
    signal.source,
    signal.issue ? `#${String(signal.issue.number)}` : signal.persona,
  ]
    .filter(Boolean)
    .join(", ");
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
  const dismissed = input.dismissed.map(
    (one, at) => `D-${String(at + 1)}: ${one.title}`,
  );
  const things = input.things.map(
    (one) =>
      `${one.id} (${one.type}, in ${one.topic ?? "no topic"}): ${one.title}`,
  );
  const topics = topicsOf(input.things);
  return [
    `The new signals:\n\n${signals.join("\n\n")}`,
    ...(things.length
      ? [
          `The things already on the page, the first first:\n${listed(things)}`,
          `The topics already on the page:\n${listed(topics)}`,
        ]
      : []),
    `The open cards on the board:\n${listed(cards)}`,
    `The open explorations:\n${listed(open)}`,
    `Signals handled before, the last first:\n${listed(handled)}`,
    `Things the team dismissed before, the last first:\n${listed(dismissed)}`,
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

// What Sieve made of the new signals: new things, the signals added to a
// thing already there, and where each new thing goes among those.
export type Sorted = {
  groups: SortGroup[];
  joins: Map<string, string[]>;
  before: Map<string, string>;
};

// The topics on the page, each once, the first first.
export const topicsOf = (things: Pick<SortGroup, "topic">[]): string[] => [
  ...new Set(things.flatMap((one) => (one.topic ? [one.topic] : []))),
];

const numberOf = (id: string) => Number(id.slice(2));

type Said = z.infer<typeof answerSchema>["things"][number];

// What Sieve proposed, kept when it makes sense: a merge names a thing there
// is, a split names signals of this thing.
function proposalsOf(
  thing: Said,
  signals: string[],
  input: SortInput,
): SortGroup["proposals"] {
  const there = new Set(input.things.map((one) => one.id));
  const sensible = (one: Said["proposals"][number]) => {
    if (one.act === "merge") return one.with !== null && there.has(one.with);
    if (one.act === "split")
      return one.signals.some((signal) => signals.includes(signal));
    return one.title !== null;
  };
  return thing.proposals.filter(sensible).map((one, at) => ({
    id: `P-${String(at + 1)}`,
    act: one.act,
    with: one.act === "merge" ? one.with : null,
    signals:
      one.act === "split"
        ? one.signals.filter((signal) => signals.includes(signal))
        : [],
    title: one.title,
    why: one.why,
  }));
}

// Heard again: the dismissed thing Sieve named, when it was dismissed, and
// how many people said it since (each interview, customer or persona once).
function againOf(
  named: string | null,
  signals: string[],
  input: SortInput,
): SortGroup["again"] {
  const found = /^D-(\d+)$/.exec(named ?? "");
  const before = found ? input.dismissed[Number(found[1]) - 1] : undefined;
  if (!before) return null;
  const voices = new Set(
    signals.flatMap((id) => {
      const signal = input.signals.find((one) => one.signal.id === id)?.signal;
      return signal
        ? [signal.interview ?? signal.customer ?? signal.persona ?? signal.id]
        : [];
    }),
  );
  return { dismissed: before.at, people: Math.max(1, voices.size) };
}

// A new thing from what Sieve said, with only the card or exploration it
// was given.
function groupOf(
  thing: Said,
  id: string,
  signals: string[],
  input: SortInput,
): SortGroup {
  const cards = new Set(input.cards.map((one) => one.number));
  const open = new Set(input.explorations.map((one) => one.id));
  const type = thing.type === "request" ? "wish" : thing.type;
  // Only a bug is handed off, and only a bug can be the same as an open card.
  const kind = type === "bug" ? "handoff" : "explore";
  const card = kind === "handoff" ? thing.card : null;
  const exploration = thing.exploration;
  return {
    id,
    title: thing.title,
    why: thing.why,
    signals,
    kind,
    topic: thing.topic,
    about: "",
    detail: "",
    type,
    area: thing.area,
    proposals: proposalsOf(thing, signals, input),
    again: againOf(thing.again, signals, input),
    card: card !== null && cards.has(card) ? card : null,
    exploration:
      exploration !== null && open.has(exploration) ? exploration : null,
    plan: null,
    moved: false,
    fresh: input.things.length ? signals : [],
    tryOut: null,
  };
}

// Sieve's things, checked: each new signal in one thing at most, signals
// it was not given left out, a card, exploration or thing it was not given
// dropped, and the new things numbered after the ones there, in Sieve's
// order.
export function sortedOf(said: string, input: SortInput): Sorted {
  const given = new Set(input.signals.map(({ signal }) => signal.id));
  const there = new Set(input.things.map((one) => one.id));
  let next = Math.max(0, ...input.things.map((one) => numberOf(one.id)));
  const taken = new Set<string>();
  const sorted: Sorted = { groups: [], joins: new Map(), before: new Map() };
  for (const thing of parsed(said).things) {
    const signals = thing.signals.filter(
      (id) => given.has(id) && !taken.has(id),
    );
    if (signals.length === 0) continue;
    signals.forEach((id) => taken.add(id));
    if (thing.joins && there.has(thing.joins)) {
      const joined = sorted.joins.get(thing.joins) ?? [];
      sorted.joins.set(thing.joins, [...joined, ...signals]);
      continue;
    }
    next += 1;
    const id = `G-${String(next)}`;
    if (thing.before && there.has(thing.before))
      sorted.before.set(id, thing.before);
    sorted.groups.push(groupOf(thing, id, signals, input));
  }
  return sorted;
}

export const groupsOf = (said: string, input: SortInput): SortGroup[] =>
  sortedOf(said, input).groups;

export async function askSieve(
  options: { claude: Claude; project: string },
  input: SortInput,
): Promise<Sorted> {
  const result = await options.claude.run({
    agent: "sorter",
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
  return sortedOf(result.text, input);
}

// The new things and the joined signals put among the things there: a
// thing with new signals gets them (and its plan made again when it had
// one), a new thing goes before the one Sieve named, else last.
export function mergedOf(things: SortGroup[], sorted: Sorted): SortGroup[] {
  const joined = things.map((one) => {
    const added = sorted.joins.get(one.id) ?? [];
    return {
      ...one,
      signals: [...one.signals, ...added],
      fresh: added,
      ...(added.length && one.plan ? { plan: null } : {}),
    };
  });
  for (const group of sorted.groups) {
    const before = sorted.before.get(group.id);
    const at = before ? joined.findIndex((one) => one.id === before) : -1;
    if (at === -1) joined.push(group);
    else joined.splice(at, 0, group);
  }
  return joined;
}

// The signals handled before, the last first, as Sieve is shown them.
export function handledOf(all: KobbleSignal[]): KobbleSignal[] {
  return all
    .filter((one) => one.status !== "new")
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, HANDLED_SHOWN);
}
