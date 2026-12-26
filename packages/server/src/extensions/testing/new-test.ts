// A new test from what the page (or another extension) asked for: the plan
// Mimic wrote, with its one to three people; or one thing one persona tries
// (a prototype's test), which is a test of one day with that as its only
// situation. A new persona in a plan is added now, when it is sent off.

import {
  type KobblePersona,
  peopleOf,
  type PersonaTest,
  type TestPersonDays,
} from "@software-factory/core";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { MOST_PEOPLE } from "./plan.ts";
import { daySchema, who } from "./prompts.ts";

const personSchema = z.object({
  id: z.string().nullable().default(null),
  name: z.string().default(""),
  place: z.string().default(""),
  about: z.string().default(""),
  story: z.string().default(""),
  days: z.array(daySchema).default([]),
  locale: z.string().nullable().default(null),
  timeZone: z.string().nullable().default(null),
});

export type AskedPerson = z.infer<typeof personSchema>;

const askedSchema = z.object({
  people: z.array(personSchema).max(MOST_PEOPLE).optional(),
  // One persona, the older way.
  persona: z.string().optional(),
  story: z.string().default(""),
  days: z.array(daySchema).optional(),
  task: z.string().trim().optional(),
  title: z.string().trim().optional(),
  question: z.string().trim().default(""),
  on: z.string().default("main"),
  product: z.string().min(1).nullable().default(null),
  locale: z.string().nullable().default(null),
  timeZone: z.string().nullable().default(null),
});

export type Asked = {
  people: AskedPerson[];
  title: string;
  question: string;
  on: string;
  product: string | null;
};

// What was asked, read; refused when it names nobody or says nothing about
// their days.
export function askedOf(body: unknown): Asked {
  const read = askedSchema.safeParse(body);
  if (!read.success) throw new Refused("Say who is tested, and on which days.");
  const asked = read.data;
  const task = asked.task;
  const one = asked.persona
    ? [
        personSchema.parse({
          id: asked.persona,
          story: asked.story,
          days: task ? [{ title: "", situations: [task] }] : (asked.days ?? []),
          locale: asked.locale,
          timeZone: asked.timeZone,
        }),
      ]
    : [];
  const people = asked.people ?? one;
  if (people.length === 0) throw new Refused("Say who is tested.");
  if (people.some((person) => person.days.length === 0))
    throw new Refused("Say what happens to the persona on their days.");
  return {
    people,
    title: asked.question || asked.title || (task ?? ""),
    question: asked.question,
    on: asked.on,
    product: asked.product,
  };
}

// The test's record, waiting its turn.
export function newTest(
  id: string,
  asked: Asked,
  people: { persona: KobblePersona; asked: AskedPerson }[],
): PersonaTest {
  const days = people.map(({ persona, asked: one }): TestPersonDays => ({
    persona: persona.id,
    story: one.story || who(persona),
    days: one.days,
    locale: one.locale,
    timeZone: one.timeZone,
  }));
  const [first, ...others] = days;
  const [lead] = people;
  if (!first || !lead) throw new Refused("Say who is tested.");
  return {
    id,
    persona: first.persona,
    title: asked.title || `${lead.persona.name}'s test`,
    story: first.story,
    days: first.days,
    ...(others.length > 0 ? { others } : {}),
    ...(asked.question ? { question: asked.question } : {}),
    on: asked.on,
    product: asked.product,
    locale: first.locale ?? null,
    timeZone: first.timeZone ?? null,
    status: "queued",
    started: null,
    ended: null,
    steps: [],
    doing: null,
    signals: [],
    problem: null,
  };
}

// The names of everyone in a test that is not finished, to keep each persona
// in one test at a time.
export const busyPersonas = (tests: PersonaTest[]): Set<string> =>
  new Set(
    tests
      .filter((one) => one.status === "queued" || one.status === "running")
      .flatMap((one) => peopleOf(one).map((person) => person.persona)),
  );
