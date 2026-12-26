// Tests: a persona lives a few days in the app, on this computer only (never
// the live app), through a browser. Mimic writes the story and the days
// (Part 0), lives one day at a time as the persona, keeping a diary of each
// moment with a picture of the screen (Part 1), then turns the diary into
// signals as the analyst (Part 2): prompts.ts. A few run at once, the
// others wait; one at a time for each persona.

import {
  type Claude,
  type KobblePersona,
  type KobbleStore,
  peopleOf,
  type PersonaTest,
  type TestPersonDays,
  type TestStep,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import {
  type App,
  type Browser,
  type BrowserWish,
  TestProblem,
} from "../../kobble/browser.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { NewSignal, SignalsPlug } from "../../plugs/signals.ts";
import { askForTest } from "./ask.ts";
import { liveDays } from "./live-days.ts";
import { askedOf, busyPersonas, newTest } from "./new-test.ts";
import { type Ask, planOf, planPrompt, type TestPlan } from "./plan.ts";
import { analystPrompt, findingsOf } from "./prompts.ts";
import { BrowserRecorder } from "./recorder.ts";
import { fileFindings } from "./findings-go.ts";
import { failedRequests, type Recording, reproOf } from "./repro.ts";
import { versionHere } from "./version.ts";

export type TestOptions = {
  claude: Claude;
  // The project, where the agents run (they read nothing in it).
  cwd: string;
  store: () => KobbleStore;
  // Personas' plug: who is tested (Testing needs Personas).
  personas: () => PersonasPlug | null;
  // Where findings go: Signals (none: nothing filed), or a prototype's own.
  signals: () => SignalsPlug | null;
  prototypeTested?: (test: PersonaTest, findings: NewSignal[]) => void;
  // The apps a persona can be sent into, for writing the story.
  apps: () => App[];
  // The address of the app under test, started on this computer: the
  // product (or the first with a web address) as it is now (main), or a
  // prototype's branch.
  app: (
    test: Pick<PersonaTest, "on" | "persona" | "product">,
  ) => Promise<string>;
  // A browser the persona agent uses through MCP.
  browser: (wish: BrowserWish) => Promise<Browser>;
  onChange: () => void;
  now?: () => Date;
  // How many run at once; AT_ONCE unless the tests say otherwise.
  atOnce?: number;
};

const PLAN_LIMIT_MS = 3 * 60_000;
// Each test is a browser and a Claude Code on the owner's computer: a few
// at once, the others wait their turn.
const AT_ONCE = 3;

export class TestRuns {
  private readonly waiting: string[] = [];
  private readonly going = new Set<Promise<void>>();
  // An app being started for a test, so two tests at once start it once.
  private readonly starting = new Map<string, Promise<string>>();
  private readonly options: TestOptions;

  constructor(options: TestOptions) {
    this.options = options;
  }

  // Mimic's plan of a run: who goes in and what happens to them, worked
  // out from the personas, the apps there are and the tests before. Nothing
  // is kept until it is sent off.
  async plan(ask: Ask): Promise<TestPlan> {
    const personas = this.options.personas()?.all() ?? [];
    if (ask.persona) this.persona(ask.persona);
    const apps = this.options.apps();
    const before = this.options
      .store()
      .all("tests")
      .slice(-10)
      .map((test) => `- ${test.title}`);
    const said = await askForTest(
      this.options.claude,
      this.options.cwd,
      planPrompt({ ask, personas, apps, before }),
      { timeLimitMs: PLAN_LIMIT_MS, Problem: Refused },
    );
    return planOf(said, { ask, personas, apps });
  }

  // A new test: it starts now when fewer than AT_ONCE run, else when one
  // of them is done. A persona already in one is refused; a new persona of
  // the plan is added now.
  start(body: unknown): PersonaTest {
    const asked = askedOf(body);
    const store = this.options.store();
    const known = asked.people.map((one) =>
      one.id ? this.persona(one.id) : null,
    );
    const busy = busyPersonas(store.all("tests"));
    const taken = known.find((one) => one && busy.has(one.id));
    if (taken) throw new Refused(`${taken.name} is in a test already.`);
    const people = asked.people.map((one, at) => ({
      persona: known[at] ?? this.addPersona(one),
      asked: one,
    }));
    const test = store.put(
      "tests",
      newTest(store.nextId("tests"), asked, people),
    );
    this.options.onChange();
    this.waiting.push(test.id);
    this.next();
    return test;
  }

  // Tests left running or waiting when the factory last stopped did not
  // finish: they say so.
  recover(): void {
    const store = this.options.store();
    for (const test of store.all("tests"))
      if (test.status === "running" || test.status === "queued")
        store.put("tests", {
          ...test,
          status: "failed",
          ended: test.ended ?? this.now(),
          doing: null,
          problem: "The factory stopped before the test finished.",
        });
  }

  async settled(): Promise<void> {
    while (this.going.size > 0) await Promise.all(this.going);
  }

  // Starts the waiting tests while fewer than AT_ONCE run.
  private next(): void {
    const most = this.options.atOnce ?? AT_ONCE;
    while (this.going.size < most && this.waiting.length > 0) {
      const id = this.waiting.shift() ?? "";
      const run: Promise<void> = this.run(id).finally(() => {
        this.going.delete(run);
        this.next();
      });
      this.going.add(run);
    }
  }

  private persona(id: string): KobblePersona {
    const persona = this.options.personas()?.get(id);
    if (!persona) throw new Refused(`There is no persona “${id}”.`);
    return persona;
  }

  private addPersona(one: {
    name: string;
    place: string;
    about: string;
  }): KobblePersona {
    const personas = this.options.personas();
    if (!personas) throw new Refused("Personas is not installed.");
    const { name, place, about } = one;
    return personas.add({ name, place, about });
  }

  private now(): string {
    return (this.options.now ?? (() => new Date()))().toISOString();
  }

  private update(id: string, change: Partial<PersonaTest>): PersonaTest {
    const store = this.options.store();
    const test = store.get("tests", id);
    if (!test) throw new TestProblem(`The test ${id} is gone.`);
    const next = store.put("tests", { ...test, ...change });
    this.options.onChange();
    return next;
  }

  // Each person lives their days, with a browser of their own; the diaries of
  // all, and which recorder kept each moment.
  private async liveAll(
    id: string,
    people: { persona: KobblePersona; days: TestPersonDays }[],
    app: string,
    open: { browsers: Browser[]; recorders: BrowserRecorder[] },
  ): Promise<{ steps: TestStep[]; keptBy: BrowserRecorder[] }> {
    const shots = this.options.store().testShots(id);
    const keptBy: BrowserRecorder[] = [];
    const steps: TestStep[] = [];
    for (const [person, { days, persona }] of people.entries()) {
      const browser = await this.options.browser({
        shots,
        locale: days.locale ?? null,
        timeZone: days.timeZone ?? null,
      });
      open.browsers.push(browser);
      // The persona reaches the browser through the recorder.
      const recorder = await new BrowserRecorder(browser.url, shots).start();
      open.recorders.push(recorder);
      const lived = await liveDays(
        {
          claude: this.options.claude,
          cwd: this.options.cwd,
          store: this.options.store,
          update: (change) => {
            this.update(id, change);
          },
        },
        { id, app, recorder, days, persona },
        { before: steps, many: people.length > 1, person },
      );
      steps.push(...lived);
      keptBy.push(...lived.map(() => recorder));
    }
    return { steps, keptBy };
  }

  private async run(id: string): Promise<void> {
    const browsers: Browser[] = [];
    const recorders: BrowserRecorder[] = [];
    try {
      const test = this.update(id, { status: "running", started: this.now() });
      const people = peopleOf(test).map((days) => {
        const persona = this.options.personas()?.get(days.persona);
        if (!persona) throw new TestProblem("Its persona is gone.");
        return { days, persona };
      });
      const app = await this.appFor(test);
      const { steps, keptBy } = await this.liveAll(id, people, app, {
        browsers,
        recorders,
      });
      const lived = this.update(id, { doing: null });
      const found = await this.analyse(lived, people, {
        steps,
        recording: (moment) =>
          (keptBy[moment - 1] ?? recorders[0])?.at(moment) ?? {
            actions: [],
            requests: [],
            errors: [],
          },
        address: app,
      });
      this.update(id, {
        status: "done",
        ended: this.now(),
        ...(lived.question ? { answer: found.answer } : {}),
        signals: found.ids,
      });
    } catch (error) {
      this.update(id, {
        status: "failed",
        ended: this.now(),
        doing: null,
        problem: error instanceof Error ? error.message : String(error),
      });
    } finally {
      for (const recorder of recorders) recorder.close();
      for (const browser of browsers) browser.close();
    }
  }

  // The app's address; the same app asked for twice at once is started once.
  private appFor(test: PersonaTest): Promise<string> {
    const key = [
      test.on,
      test.product ?? "",
      test.on === "main" ? "" : test.persona,
    ].join(" ");
    const known = this.starting.get(key);
    if (known) return known;
    const started = this.options.app(test).finally(() => {
      this.starting.delete(key);
    });
    this.starting.set(key, started);
    return started;
  }

  // Part 2: the analyst turns the diary into signals, each at its moment,
  // and answers the team's question. A bug comes with how to reproduce it
  // (repro.ts).
  private async analyse(
    test: PersonaTest,
    people: { persona: KobblePersona; days: TestPersonDays }[],
    of: { steps: TestStep[]; recording: Recording; address: string },
  ): Promise<{ ids: string[]; answer: string | null }> {
    const { steps, recording } = of;
    const said = await askForTest(
      this.options.claude,
      this.options.cwd,
      analystPrompt(
        test,
        people.map(({ persona, days }) => ({ persona, story: days.story })),
        steps,
        failedRequests(steps, recording),
      ),
    );
    const found = findingsOf(said, {
      test,
      steps,
      at: this.now(),
      repro: (moment) => reproOf(test, of, moment),
    });
    const version = await versionHere(this.options.cwd);
    const ids = fileFindings(
      this.options,
      test,
      found.signals.map((one) => ({
        ...one,
        ...(version ? { version } : {}),
      })),
    );
    return { ids, answer: found.answer };
  }
}
