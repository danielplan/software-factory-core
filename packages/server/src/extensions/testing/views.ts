// What the Testing pages show, worked out from the tests, the personas
// (Personas' plug) and the signals each test filed (Signals' plug: none
// while Signals is not installed).

import {
  type Face,
  faceOf,
  type KobblePersona,
  type KobbleSignal,
  type KobbleStore,
  peopleOf,
  type PersonaTest,
  type TestStep,
} from "@software-factory/core";

import { type SignalRow, signalRows } from "../../kobble/signal-rows.ts";
import type { TestNow } from "../../plugs/tests.ts";
import { NotFound } from "../../refused.ts";

// Who a test is about, as the pages show them.
export type TestPersona = Pick<
  KobblePersona,
  "id" | "name" | "place" | "about"
> & { face: Face };

// How one moment went: the kind of the worst signal filed at it; with none,
// ok when it went as the persona expected, else a surprise.
export type MomentKind = "ok" | "surprise" | "idea" | "question" | "bug";

export type TestRow = {
  id: string;
  title: string;
  persona: TestPersona | null;
  // Everyone in it, the first one first.
  people: TestPersona[];
  // What the team wanted to find out, and the answer the days gave.
  question: string | null;
  answer: string | null;
  status: PersonaTest["status"];
  on: string;
  started: string | null;
  ended: string | null;
  doing: string | null;
  problem: string | null;
  days: number;
  // The day the persona got stuck on, when they did.
  stuck: number | null;
  moments: MomentKind[];
  counts: { bug: number; idea: number; question: number };
};

export type TestMoment = TestStep & {
  number: number;
  signals: SignalRow[];
};

export type TestPage = {
  test: TestRow & {
    // Each person's story, the titles of their days and the day they got
    // stuck on.
    stories: {
      persona: string;
      story: string;
      dayTitles: string[];
      stuck: number | null;
    }[];
    errors: { day: number; text: string; persona?: string | undefined }[];
  };
  moments: TestMoment[];
  // Signals filed for the whole test, not at a moment.
  other: SignalRow[];
};

const going = (test: PersonaTest) =>
  test.status === "queued" || test.status === "running";

const WORST: MomentKind[] = ["bug", "question", "idea"];

function personaOf(persona: KobblePersona | undefined): TestPersona | null {
  if (!persona) return null;
  const { id, name, place, about } = persona;
  return { id, name, place, about, face: faceOf(persona) };
}

function filedBy(test: PersonaTest, signals: KobbleSignal[]): KobbleSignal[] {
  return signals.filter((signal) => test.signals.includes(signal.id));
}

function kindAt(
  step: TestStep,
  number: number,
  filed: KobbleSignal[],
): MomentKind {
  const here = filed.filter((signal) => signal.step?.number === number);
  const worst = WORST.find((kind) => here.some((one) => one.type === kind));
  return worst ?? (step.asExpected ? "ok" : "surprise");
}

function rowOf(
  test: PersonaTest,
  personas: KobblePersona[],
  signals: KobbleSignal[],
): TestRow {
  const filed = filedBy(test, signals);
  const count = (type: string) =>
    filed.filter((signal) => signal.type === type).length;
  return {
    id: test.id,
    title: test.title,
    persona: personaOf(personas.find((one) => one.id === test.persona)),
    people: peopleOf(test).flatMap(
      (one) => personaOf(personas.find((p) => p.id === one.persona)) ?? [],
    ),
    question: test.question ?? null,
    answer: test.answer ?? null,
    status: test.status,
    on: test.on,
    started: test.started,
    ended: test.ended,
    doing: test.doing ?? null,
    problem: test.problem,
    days: Math.max(...peopleOf(test).map((one) => one.days.length)),
    stuck: test.stuck ?? null,
    moments: test.steps.map((step, index) => kindAt(step, index + 1, filed)),
    counts: {
      bug: count("bug"),
      idea: count("idea"),
      question: count("question"),
    },
  };
}

// The tests running or waiting now, for Signals and Explorations.
export function testsNow(
  store: KobbleStore,
  personas: KobblePersona[],
): TestNow[] {
  return store
    .all("tests")
    .filter(going)
    .flatMap((test) =>
      peopleOf(test).flatMap(({ persona: id }) => {
        const persona = personas.find((one) => one.id === id);
        if (!persona) return [];
        return [
          {
            id: test.id,
            persona: persona.id,
            name: persona.name,
            face: faceOf(persona),
            status: test.status,
            doing: test.doing ?? null,
          },
        ];
      }),
    );
}

// Every test, the last one first, and the personas there are (to start
// one).
export function testsView(
  store: KobbleStore,
  personas: KobblePersona[],
  signals: KobbleSignal[],
): { tests: TestRow[]; personas: TestPersona[] } {
  return {
    tests: store
      .all("tests")
      .reverse()
      .map((test) => rowOf(test, personas, signals)),
    personas: personas.flatMap((one) => personaOf(one) ?? []),
  };
}

// One test: its story, its moments day by day with what was filed at each.
export function testPage(
  store: KobbleStore,
  id: string,
  personas: KobblePersona[],
  signals: KobbleSignal[],
): TestPage {
  const test = store.get("tests", id);
  if (!test) throw new NotFound(`There is no test “${id}”.`);
  const rows = signalRows(filedBy(test, signals), personas);
  return {
    test: {
      ...rowOf(test, personas, signals),
      stories: peopleOf(test).map((one) => ({
        persona: one.persona,
        story: one.story,
        dayTitles: one.days.map((day) => day.title),
        stuck: one.stuck ?? null,
      })),
      errors: test.errors ?? [],
    },
    moments: test.steps.map((step, index) => ({
      ...step,
      number: index + 1,
      signals: rows.filter((row) => row.step?.number === index + 1),
    })),
    other: rows.filter((row) => !row.step),
  };
}
