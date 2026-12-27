// Part 1 of a test: one person lives their days in the app through the
// browser only, one day after another, keeping a diary.

import type {
  Claude,
  KobblePersona,
  KobbleStore,
  PersonaTest,
  TestDay,
  TestPersonDays,
  TestStep,
} from "@software-factory/core";

import { browserMcp } from "../../kobble/browser.ts";
import { askForTest } from "./ask.ts";
import { BrowserConsole } from "./browser-console.ts";
import {
  dayPrompt,
  diaryOf,
  stepNow,
  stepNumber,
  type NoWayIn,
} from "./prompts.ts";
import type { BrowserRecorder } from "./recorder.ts";

export type LiveOptions = {
  claude: Claude;
  cwd: string;
  store: () => KobbleStore;
  update: (change: Partial<PersonaTest>) => void;
  // The persona could not get into the app at all.
  noWayIn?: (why: NoWayIn) => void;
};

export type Living = {
  id: string;
  app: string;
  signIn: { user: string; password: string } | undefined;
  recorder: BrowserRecorder;
  days: TestPersonDays;
  persona: KobblePersona;
};

export type SoFar = {
  // The moments of those who lived before.
  before: TestStep[];
  // There are several people, and this one's place among them.
  many: boolean;
  person: number;
};

// One person's days, one after another, until the last or the one they got
// stuck on; their diary. The test keeps everyone's diary so far.
export async function liveDays(
  options: LiveOptions,
  living: Living,
  so: SoFar,
): Promise<TestStep[]> {
  const { id, days, persona } = living;
  const shots = options.store().testShots(id);
  const reported = new BrowserConsole(shots);
  const own: TestStep[] = [];
  for (const [index, day] of days.days.entries()) {
    const number = index + 1;
    const lived = await liveDay(options, living, so, {
      shots,
      number,
      day,
      before: own,
    });
    own.push(...lived.steps.map((step) => ({ ...step, persona: persona.id })));
    const test = options.store().get("tests", id);
    const stuck = lived.stuck ? number : null;
    options.update({
      steps: [...so.before, ...own],
      errors: [
        ...(test?.errors ?? []),
        ...reported.errors().map((text) => ({
          day: number,
          text,
          persona: persona.id,
        })),
      ],
      ...(test && stuck ? stuckFor(test, persona.id, stuck) : {}),
    });
    // Stuck as the person would be: the days after would only repeat it.
    if (lived.noWayIn) options.noWayIn?.(lived.noWayIn);
    if (stuck) break;
  }
  return own;
}

// One day: the persona says the moment they are at as they go.
async function liveDay(
  options: LiveOptions,
  { id, app, signIn, recorder, days, persona }: Living,
  so: SoFar,
  today: {
    shots: string;
    number: number;
    day: TestDay;
    before: TestStep[];
  },
): Promise<{ steps: TestStep[]; stuck: boolean; noWayIn: NoWayIn | null }> {
  let doing: string | null = null;
  const { number } = today;
  // Each moment's actions are kept at it, numbered over all the diaries.
  const first = so.before.length + today.before.length + 1;
  recorder.first = first;
  recorder.moment = first;
  const said = await askForTest(
    options.claude,
    options.cwd,
    dayPrompt({
      ...today,
      story: days.story,
      of: days.days.length,
      person: so.person,
      persona,
      app,
      signIn,
    }),
    {
      mcp: browserMcp({ url: recorder.url }),
      onText: (text) => {
        const step = stepNumber(text);
        if (step) recorder.moment = first - 1 + step;
        const now = stepNow(text);
        if (now && now !== doing) {
          doing = now;
          const who = so.many ? `${persona.name}, ` : "";
          options.update({ doing: `${who}Day ${String(number)}, ${now}` });
        }
      },
    },
  );
  return diaryOf(said, number, (shot) =>
    Boolean(options.store().testShotFile(id, shot)),
  );
}

// The day someone got stuck on, kept with them.
function stuckFor(
  test: PersonaTest,
  persona: string,
  stuck: number,
): Partial<PersonaTest> {
  if (persona === test.persona) return { stuck };
  return {
    others: (test.others ?? []).map((one) =>
      one.persona === persona ? { ...one, stuck } : one,
    ),
  };
}
