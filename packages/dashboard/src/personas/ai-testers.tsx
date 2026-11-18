// Prototype: sending an AI tester in, one at a time, by hand. On a
// persona's Tests tab the kobold suggests a task from the persona's journey,
// in the app the persona uses (a driver the driver app, an operator the
// admin page); the team edits it and presses Run. Several runs go side by
// side, each showing its steps as they happen, and what the tester ran into
// comes back as signals (a bug, an idea, an open question), each linked to
// its step. The runs and their signals are made up, here in the browser.

import { Play, RefreshCw } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import type { KobblePersonaPage } from "@/api";
import { KoboldHead, PersonaFace } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CARD } from "@/signals/bits";

import { StatusIcon } from "./test-bits";

type Persona = KobblePersonaPage["persona"];
type App = "app" | "admin";
type Kind = "bug" | "idea" | "question";
type Step = {
  did: string;
  expected: string;
  asExpected: boolean;
  signal?: { kind: Kind; text: string };
};
type Script = { task: string; steps: Step[] };
type Run = {
  id: number;
  persona: string;
  task: string;
  app: App;
  steps: Step[];
  started: number;
};

const APP_WORDS: Record<App, string> = {
  app: "Their app",
  admin: "The admin page",
};

// The app a persona uses, guessed from who they are: people who run the
// business use the admin page, everyone else the app made for them.
function appOf(persona: Persona): App {
  return /admin|operat|dispatch|manag|support|staff|back.?office/i.test(
    `${persona.place} ${persona.about}`,
  )
    ? "admin"
    : "app";
}

// Made-up suggestions, as if the kobold read the persona's journey.
function scriptsFor(name: string, app: App): Script[] {
  if (app === "admin")
    return [
      {
        task: `Start the day: find what needs ${name}'s attention first and deal with the most urgent thing`,
        steps: [
          { did: "Signed in to the admin page", expected: "To land on today's work", asExpected: true },
          { did: "Looked for what is late or stuck", expected: "A list sorted by urgency", asExpected: false, signal: { kind: "idea", text: "Nothing says what is urgent: a “needs you now” list at the top would save the first ten minutes of the day" } },
          { did: "Opened the oldest open item", expected: "Its whole history in one place", asExpected: true },
          { did: "Reassigned it to someone else", expected: "A confirmation and the item moved", asExpected: false, signal: { kind: "bug", text: "Reassigning shows no confirmation and the item stays in the old list until a reload" } },
          { did: "Went back to the list", expected: "The item gone from it", asExpected: true },
        ],
      },
      {
        task: `Answer a customer who says their order never arrived, as ${name} would`,
        steps: [
          { did: "Searched for the customer by name", expected: "To find them at once", asExpected: true },
          { did: "Opened their last order", expected: "Where it is and who has it", asExpected: false, signal: { kind: "question", text: "Should the admin page show where an order is right now, or only its last status? We have not decided" } },
          { did: "Wrote to the customer from the order", expected: "A way to message them", asExpected: false, signal: { kind: "bug", text: "There is no way to write to the customer from an order; the tester had to copy the email by hand" } },
          { did: "Marked the order as looked into", expected: "A note others can see", asExpected: true },
        ],
      },
    ];
  return [
    {
      task: `Do the one thing ${name} came for, from opening the app to the end, without help`,
      steps: [
        { did: "Opened the app and signed in", expected: "To start where they left off", asExpected: true },
        { did: "Looked for today's task on the first screen", expected: "It shown first", asExpected: false, signal: { kind: "idea", text: "Today's task is two taps away; putting it on the first screen would match how the day starts" } },
        { did: "Started the task", expected: "Clear next steps", asExpected: true },
        { did: "Lost the connection for a moment", expected: "The app to keep what was done", asExpected: false, signal: { kind: "bug", text: "After the connection came back, the last step was gone and had to be done again" } },
        { did: "Finished the task", expected: "A clear “done”", asExpected: true },
      ],
    },
    {
      task: `Change something halfway: ${name} has to stop and come back an hour later`,
      steps: [
        { did: "Started the usual task", expected: "Same as always", asExpected: true },
        { did: "Left the app open in the background", expected: "Nothing lost", asExpected: true },
        { did: "Came back an hour later", expected: "To pick up where they stopped", asExpected: false, signal: { kind: "question", text: "After how long should the app ask to sign in again? Nobody has said what is safe for this persona" } },
        { did: "Went on and finished", expected: "The same end as without the break", asExpected: true },
      ],
    },
  ];
}

// The runs started on this page, kept while the dashboard is open.
let runs: Run[] = [];
const listeners = new Set<() => void>();
function addRun(run: Run) {
  runs = [run, ...runs];
  for (const listen of listeners) listen();
}
function useRuns(persona: string): Run[] {
  const all = useSyncExternalStore(
    (listen) => {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },
    () => runs,
  );
  return all.filter((run) => run.persona === persona);
}

// Each step takes this long, so a run can be watched.
const STEP_MS = 2200;

function useNow(on: boolean): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 400);
    return () => {
      clearInterval(timer);
    };
  }, [on]);
  return now;
}

export function AiTesters({ persona }: Readonly<{ persona: Persona }>) {
  const mine = useRuns(persona.id);
  const now = useNow(mine.length > 0);
  return (
    <>
      <SendTester persona={persona} />
      {mine.length > 0 && (
        <>
          <h2 className="mt-6 mb-3 text-[17px] font-semibold tracking-[-0.01em]">
            Testers sent in
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {mine.map((run) => (
              <RunCard key={run.id} run={run} persona={persona} now={now} />
            ))}
          </div>
        </>
      )}
      <p className="mt-4 mb-7 text-[12.5px] text-muted-foreground">
        Later: the testers run again by themselves after each merge. Connecting
        the live app is for later too, in Settings.
      </p>
    </>
  );
}

function SendTester({ persona }: Readonly<{ persona: Persona }>) {
  const [app, setApp] = useState<App>(appOf(persona));
  const [pick, setPick] = useState(0);
  const scripts = scriptsFor(persona.name, app);
  const script = scripts[pick % scripts.length] ?? scripts[0];
  const [task, setTask] = useState(script?.task ?? "");
  const suggest = (nextApp: App, nextPick: number) => {
    const next = scriptsFor(persona.name, nextApp);
    setApp(nextApp);
    setPick(nextPick);
    setTask(next[nextPick % next.length]?.task ?? "");
  };
  const run = () => {
    if (!script) return;
    addRun({
      id: Date.now(),
      persona: persona.id,
      task: task.trim(),
      app,
      steps: script.steps,
      started: Date.now(),
    });
    suggest(app, pick + 1);
  };
  return (
    <div className={cn(CARD, "mb-2 px-5 py-[18px]")}>
      <div className="mb-2.5 flex items-center gap-2 text-[13px] text-foreground-2">
        <KoboldHead size={20} />
        <span>
          The kobold suggests, from {persona.name}'s journey. Change it as you
          like.
        </span>
      </div>
      <textarea
        aria-label="The task"
        value={task}
        rows={2}
        onChange={(event) => {
          setTask(event.target.value);
        }}
        className="min-h-[60px] w-full resize-none rounded-[14px] bg-ground px-4 py-3.5 outline-none placeholder:text-faint focus-visible:ring-[3px] focus-visible:ring-ring/30"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <div
          role="radiogroup"
          aria-label="Which app"
          className="inline-flex gap-0.5 rounded-[12px] bg-[#eceef2] p-1"
        >
          {(["app", "admin"] as const).map((one) => (
            <button
              key={one}
              type="button"
              role="radio"
              aria-checked={app === one}
              onClick={() => {
                suggest(one, 0);
              }}
              className={cn(
                "h-7 rounded-[9px] px-3 text-[12.5px] font-medium text-muted-foreground",
                app === one &&
                  "bg-card text-foreground shadow-[0_1px_3px_rgb(20_24_36/0.1)]",
              )}
            >
              {APP_WORDS[one]}
            </button>
          ))}
        </div>
        <Button
          variant="ring"
          size="pill"
          onClick={() => {
            suggest(app, pick + 1);
          }}
        >
          <RefreshCw aria-hidden strokeWidth={2.2} className="size-3.5" />
          Another task
        </Button>
        <span className="text-[12.5px] text-muted-foreground">
          Made-up runs, for this prototype
        </span>
        <Button
          size="pill"
          className="ml-auto"
          disabled={!task.trim()}
          onClick={run}
        >
          <Play aria-hidden strokeWidth={2.2} className="size-3.5" />
          Run
        </Button>
      </div>
    </div>
  );
}

const KINDS: Record<Kind, { words: string; tone: string }> = {
  bug: { words: "Bug", tone: "bg-type-bug/10 text-type-bug" },
  idea: { words: "Idea", tone: "bg-type-request/10 text-type-request" },
  question: {
    words: "Open question",
    tone: "bg-type-feedback/10 text-type-feedback",
  },
};

function RunCard({
  run,
  persona,
  now,
}: Readonly<{ run: Run; persona: Persona; now: number }>) {
  const [lit, setLit] = useState<number | null>(null);
  const shown = Math.min(
    run.steps.length,
    Math.floor((now - run.started) / STEP_MS),
  );
  const done = shown === run.steps.length;
  const signals = run.steps
    .slice(0, shown)
    .map((step, at) => ({ at, signal: step.signal }))
    .filter((one) => one.signal !== undefined);
  return (
    <div className={cn(CARD, "flex flex-col px-5 py-4")}>
      <div className="mb-2 flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <StatusIcon status={done ? "done" : "running"} size={14} />
        <span>
          {done
            ? `Done · ${String(signals.length)} signals`
            : `Step ${String(shown + 1)} of ${String(run.steps.length)}…`}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5">
          <PersonaFace face={persona.face} size={18} />
          {APP_WORDS[run.app]}
        </span>
      </div>
      <div className="mb-3 font-semibold">{run.task}</div>
      <ol className="grid gap-1">
        {run.steps.slice(0, shown).map((step, at) => (
          <li
            key={at}
            className={cn(
              "flex items-start gap-2 rounded-[8px] px-2 py-1 text-[13px] transition-colors",
              lit === at && "bg-blue/10",
            )}
          >
            <span className="w-4 text-muted-foreground">{at + 1}</span>
            <span className="flex-1">
              {step.did}
              {!step.asExpected && (
                <span className="block text-[12px] text-muted-foreground">
                  Expected: {step.expected}
                </span>
              )}
            </span>
            {!step.asExpected && (
              <span className="text-[11.5px] font-medium text-[#c4323a]">
                Surprised
              </span>
            )}
          </li>
        ))}
        {!done && (
          <li className="px-2 py-1 text-[12.5px] text-muted-foreground">
            {persona.name}'s tester is using the app…
          </li>
        )}
      </ol>
      {signals.length > 0 && (
        <div className="mt-3 grid gap-2 border-t border-border-soft pt-3">
          {signals.map(({ at, signal }) =>
            signal ? (
              <div key={at} className="flex items-start gap-2 text-[13px]">
                <span
                  className={cn(
                    "inline-flex h-[22px] flex-none items-center rounded-full px-2.5 text-[11.5px] font-medium whitespace-nowrap",
                    KINDS[signal.kind].tone,
                  )}
                >
                  {KINDS[signal.kind].words}
                </span>
                <span className="flex-1">
                  {signal.text}{" "}
                  <button
                    type="button"
                    className="font-semibold text-blue"
                    onMouseEnter={() => {
                      setLit(at);
                    }}
                    onMouseLeave={() => {
                      setLit(null);
                    }}
                    onFocus={() => {
                      setLit(at);
                    }}
                    onBlur={() => {
                      setLit(null);
                    }}
                  >
                    at step {at + 1}
                  </button>
                </span>
              </div>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
