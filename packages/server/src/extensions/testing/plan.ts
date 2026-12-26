// Mimic's plan of a run (Part 0): one to three people who live a few ordinary
// days, each with their story and what happens to them. The team's question
// is optional; the plan can be changed in words. Nothing is kept: the plan
// lives on the page until it is sent off (new-test.ts).

import {
  type Face,
  faceFrom,
  faceOf,
  type KobblePersona,
  type TestDay,
} from "@software-factory/core";
import { z } from "zod";

import type { App } from "../../kobble/browser.ts";
import { Refused } from "../../refused.ts";
import { answerOf, daySchema, who } from "./prompts.ts";

export const MOST_PEOPLE = 3;

// Someone in the plan: who they are (without an id while they are new and
// only added when the plan is sent off), and their days.
export type PlanPerson = {
  id: string | null;
  name: string;
  place: string;
  about: string;
  face: Face;
  story: string;
  days: TestDay[];
  locale: string | null;
  timeZone: string | null;
};

export type TestPlan = {
  title: string;
  question: string;
  product: string | null;
  app: string | null;
  people: PlanPerson[];
};

export type Ask = {
  question: string;
  // The one persona the team asked to test with.
  persona: string | null;
  // The plan before, and what to change about it, in the team's words.
  plan?: TestPlan;
  change?: string;
};

const personSchema = z.object({
  persona: z.string().nullable().optional(),
  name: z.string().optional(),
  place: z.string().optional(),
  about: z.string().optional(),
  story: z.string().trim().min(1),
  locale: z.string().nullable().optional(),
  timeZone: z.string().nullable().optional(),
  days: z.array(daySchema).min(1),
});

const answerSchema = z.object({
  app: z.string().nullable().optional(),
  title: z.string().trim().min(1),
  people: z.array(personSchema).min(1),
});

export function planPrompt(on: {
  ask: Ask;
  personas: KobblePersona[];
  apps: App[];
  before: string[];
}): string {
  const { ask, personas, apps, before } = on;
  const apart = apps.map((app) => `- ${app.id}: ${app.name}, ${app.does}`);
  return [
    "Part 0: plan the run.",
    whoFits(ask, personas),
    apps.length > 0 ? `The apps:\n${apart.join("\n")}` : "There is one app.",
    before.length > 0
      ? `Tests before:\n${before.join("\n")}`
      : "This is the first test.",
    ask.question
      ? `The team wants to find out: ${ask.question}\nKeep the days ordinary: they are not steered towards it.`
      : "No question: ordinary days.",
    ...changed(ask),
  ].join("\n\n");
}

// Whom the plan may choose.
function whoFits(ask: Ask, personas: KobblePersona[]): string {
  const chosen = personas.filter((one) => one.id === ask.persona);
  const from = chosen.length > 0 ? chosen : personas;
  if (from.length === 0)
    return "There is no persona yet: suggest one, new (no `persona`, with `name`, `place` and `about`).";
  const listed = from.map((one) => `- ${one.id}: ${who(one)}`).join("\n");
  const intro =
    chosen.length > 0
      ? "The team asked for this persona only:"
      : `The personas; choose one to ${String(MOST_PEOPLE)} who fit:`;
  return `${intro}\n${listed}`;
}

// The plan before and what to change about it, if anything.
function changed(ask: Ask): string[] {
  if (!ask.plan || !ask.change) return [];
  const before = ask.plan.people.map(({ id, name, days }) => ({
    persona: id,
    name,
    days,
  }));
  return [
    `The plan before:\n${JSON.stringify(before)}\nThe team asks to change it: ${ask.change}`,
  ];
}

// One person of the answer, as who there is or as someone new; null without
// a name.
function personOf(
  one: z.infer<typeof personSchema>,
  personas: KobblePersona[],
): PlanPerson | null {
  const known = personas.find((persona) => persona.id === one.persona);
  const { name, place, about } = known ?? newOf(one);
  if (!name) return null;
  return {
    id: known?.id ?? null,
    name,
    place,
    about,
    face: known ? faceOf(known) : faceFrom({ name, about, place }),
    story: one.story,
    days: one.days,
    locale: one.locale ?? null,
    timeZone: one.timeZone ?? null,
  };
}

const newOf = (one: z.infer<typeof personSchema>) => ({
  name: one.name?.trim() ?? "",
  place: one.place ?? "",
  about: one.about ?? "",
});

// Mimic's plan, read: the people it chose that there are, or new ones, at
// most three; with the persona asked for, only that one.
export function planOf(
  said: string,
  on: { ask: Ask; personas: KobblePersona[]; apps: App[] },
): TestPlan {
  const { ask, personas, apps } = on;
  const answer = answerOf(said, answerSchema, "plan", Refused);
  const app = apps.find((one) => one.id === answer.app) ?? apps[0];
  const seen = new Set<string>();
  const people = answer.people.flatMap((one) => {
    const person = personOf(one, personas);
    if (!person || seen.has(person.id ?? person.name)) return [];
    if (ask.persona && person.id !== ask.persona) return [];
    // A new persona is suggested only while there is none yet.
    if (!person.id && personas.length > 0) return [];
    seen.add(person.id ?? person.name);
    return [person];
  });
  if (people.length === 0)
    throw new Refused("The kobold's plan could not be read.");
  return {
    title: ask.question || answer.title,
    question: ask.question,
    product: app?.id ?? null,
    app: app?.name ?? null,
    people: people.slice(0, MOST_PEOPLE),
  };
}
