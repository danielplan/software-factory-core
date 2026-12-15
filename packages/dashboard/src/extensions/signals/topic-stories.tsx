// Prototype (X-36): Sieve's topic stories on the Signals page. The topics,
// threads and signals below are made up, to show how the page would look;
// ?state=empty|first-visit|busy|long-values|service-failing|slow-load shows the other states.

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Kind = "User words" | "Team note" | "Test finding" | "App event";
type Signal = { kind: Kind; words: string; where: string };
type Thread = {
  title: string;
  signals: Signal[];
  ideas: string[];
  settled: string[];
  open: string[];
  challenged?: boolean;
  fresh?: number;
};
type Topic = {
  name: string;
  goal: string;
  round: string | null;
  threads: Thread[];
};

const KIND_TONE: Record<Kind, string> = {
  "User words": "bg-source-app/10 text-source-app",
  "Team note": "bg-type-feedback/10 text-type-feedback",
  "Test finding": "bg-wash text-blue",
  "App event": "bg-type-bug/10 text-type-bug",
};

const BASE: Topic[] = [
  {
    name: "Getting started",
    goal: "A new team reaches its first prototype without help.",
    round: "A test finding challenges the checklist idea: the persona skipped it.",
    threads: [
      {
        title: "The setup step is unclear",
        fresh: 2,
        challenged: true,
        signals: [
          { kind: "User words", words: "I didn't know what to click.", where: "Talk with Mira, 12:40" },
          { kind: "App event", words: "Setup wizard failed on step 2.", where: "Error #84" },
          { kind: "Test finding", words: "Persona could not finish setup and left.", where: "Test T-12" },
          { kind: "Team note", words: "Add a checklist to the first screen.", where: "Backlog #31" },
        ],
        ideas: ["A checklist on the first screen", "A short video"],
        settled: ["The wording of step 2 changes"],
        open: ["Who should see the help first?"],
      },
      {
        title: "New teams do not see the example company",
        signals: [
          { kind: "User words", words: "Is there a demo I can look at?", where: "Talk with Mira, 21:05" },
          { kind: "Team note", words: "Show Acme right after sign-up.", where: "Retrospective, week 48" },
        ],
        ideas: ["Open Acme by default"],
        settled: [],
        open: ["Can a team hide it later?"],
      },
    ],
  },
  {
    name: "Board",
    goal: "Cards are easy to find and easy to understand.",
    round: "Two new app events joined the thread about finding cards.",
    threads: [
      {
        title: "Cards are hard to find",
        fresh: 2,
        signals: [
          { kind: "User words", words: "I scrolled for a minute to find my card.", where: "Talk with Jonas, 08:12" },
          { kind: "App event", words: "Board opened 14 times, search used 0 times.", where: "Usage, last 7 days" },
          { kind: "Test finding", words: "Persona gave up looking for a card in Done.", where: "Test T-19" },
        ],
        ideas: ["A search field", "Filter by column"],
        settled: [],
        open: ["Search or filter first?"],
      },
    ],
  },
  {
    name: "Builds",
    goal: "A team trusts what the builder hands back.",
    round: null,
    threads: [
      {
        title: "Builds fail without saying why",
        signals: [
          { kind: "App event", words: "Build stopped: no browser installed.", where: "Error #77" },
          { kind: "Team note", words: "Say in one line what went wrong.", where: "Backlog #40" },
        ],
        ideas: ["A plain-words failure line on the card"],
        settled: ["Failures always show on the card"],
        open: [],
      },
    ],
  },
];

const LONG =
  "I opened the page on my laptop at the end of a very long day, looked at every single column twice, and still could not tell which card was the one my colleague had told me about on the phone that morning.";

function build(state: string): Topic[] {
  if (state === "empty" || state === "first-visit") return [];
  if (state === "busy") {
    return Array.from({ length: 24 }, (_, i) => ({
      ...BASE[i % BASE.length],
      name: `${BASE[i % BASE.length].name} ${i < 3 ? "" : i + 1}`.trim(),
      round: i % 3 === 0 ? BASE[i % BASE.length].round : null,
    }));
  }
  if (state === "long-values") {
    return BASE.map((topic, i) =>
      i === 0
        ? {
            ...topic,
            threads: topic.threads.map((thread) => ({
              ...thread,
              title: `${thread.title}, and nobody on the team could say for sure where people got stuck first`,
              signals: thread.signals.map((one) => ({ ...one, words: LONG })),
            })),
          }
        : topic,
    );
  }
  return BASE;
}

function Counts({ thread }: Readonly<{ thread: Thread }>) {
  const kinds = new Map<Kind, number>();
  for (const one of thread.signals) {
    kinds.set(one.kind, (kinds.get(one.kind) ?? 0) + 1);
  }
  return (
    <span className="text-[12.5px] text-muted-foreground">
      {[...kinds].map(([kind, n]) => `${n} ${kind}`).join(" · ")}
    </span>
  );
}

function Line({ label, items }: Readonly<{ label: string; items: string[] }>) {
  if (items.length === 0) return null;
  return (
    <p className="m-0 text-[13px]">
      <span className="font-semibold text-label">{label}: </span>
      {items.join(" · ")}
    </p>
  );
}

function ThreadView({ thread }: Readonly<{ thread: Thread }>) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-[12px] border border-border bg-page px-3.5 py-2.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="text-[14px] font-medium">{thread.title}</span>
            {thread.challenged && (
              <span className="rounded-full bg-type-bug/10 px-2 py-px text-[11.5px] font-medium text-type-bug">
                challenged
              </span>
            )}
            {thread.fresh && (
              <span className="rounded-full bg-wash px-2 py-px text-[11.5px] font-semibold text-blue">
                +{thread.fresh} new
              </span>
            )}
          </span>
          <Counts thread={thread} />
        </button>
        <button type="button" className="cursor-pointer rounded-full border border-border bg-panel px-3 py-1 text-[12.5px] font-medium">
          Explore
        </button>
        <button type="button" className="cursor-pointer rounded-full bg-primary px-3 py-1 text-[12.5px] font-medium text-primary-foreground">
          Hand off
        </button>
      </div>
      {open && (
        <div className="mt-2.5 grid gap-1.5 border-t border-border pt-2.5">
          {thread.signals.map((one) => (
            <div key={one.words + one.where} className="flex items-start gap-2 text-[13px]">
              <span className={cn("mt-px flex-none rounded-full px-2 py-px text-[11.5px] font-medium", KIND_TONE[one.kind])}>
                {one.kind}
              </span>
              <span className="min-w-0">
                “{one.words}”
                <span className="block text-[12px] text-muted-foreground">{one.where}</span>
              </span>
            </div>
          ))}
          <div className="mt-1 grid gap-0.5">
            <Line label="Ideas" items={thread.ideas} />
            <Line label="Settled" items={thread.settled} />
            <Line label="Still open" items={thread.open} />
          </div>
        </div>
      )}
    </div>
  );
}

function TopicCard({ topic, start }: Readonly<{ topic: Topic; start: boolean }>) {
  const [open, setOpen] = useState(start);
  const signals = topic.threads.reduce((n, one) => n + one.signals.length, 0);
  const quiet = topic.round === null;
  return (
    <article className="overflow-hidden rounded-[14px] border border-border bg-panel">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-hover"
      >
        <ChevronDown
          aria-hidden
          strokeWidth={2.2}
          className={cn("size-4 flex-none text-label transition-transform", !open && "-rotate-90")}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{topic.name}</span>
          <span className="block text-[12.5px] text-muted-foreground">
            {topic.threads.length} threads · {signals} signals{quiet ? " · quiet" : ""}
          </span>
        </span>
        {!quiet && (
          <span className="rounded-full bg-wash px-2 py-px text-[11.5px] font-semibold text-blue">
            changed this round
          </span>
        )}
      </button>
      {open && (
        <div className="grid gap-2.5 border-t border-border px-4 py-3">
          <p className="m-0 text-[13.5px]">
            <span className="font-semibold">We want to change: </span>
            {topic.goal}
          </p>
          {topic.round && (
            <p className="m-0 rounded-[8px] bg-wash px-3 py-1.5 text-[12.5px] text-wash-foreground">
              This round: {topic.round}
            </p>
          )}
          {topic.threads.map((thread) => (
            <ThreadView key={thread.title} thread={thread} />
          ))}
        </div>
      )}
    </article>
  );
}

export function TopicStories() {
  const state = new URLSearchParams(window.location.search).get("state") ?? "everyday";
  const [ready, setReady] = useState(state !== "slow-load");
  useEffect(() => {
    if (state !== "slow-load") return;
    const timer = window.setTimeout(() => {
      setReady(true);
    }, 4000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [state]);

  const head = (
    <div className="mt-6 mb-2.5 flex items-center gap-2">
      <span className="text-[13px] font-semibold text-label">Topics</span>
      <span className="ml-3 flex gap-1.5 text-[12.5px] text-muted-foreground">
        <span className="rounded-full bg-primary px-2.5 py-0.5 text-primary-foreground">Topics</span>
        <span className="rounded-full border border-border px-2.5 py-0.5">All signals</span>
        <span className="rounded-full border border-border px-2.5 py-0.5">Talks</span>
      </span>
    </div>
  );
  if (state === "service-failing") {
    return (
      <section>
        {head}
        <p className="rounded-[12px] border border-border bg-panel p-4 text-[13.5px]">
          Sieve could not read the topics. What was there is kept. Try again in a moment.
        </p>
      </section>
    );
  }
  if (!ready) {
    return (
      <section>
        {head}
        <p className="py-8 text-center text-muted-foreground">Sieve is reading the topics…</p>
      </section>
    );
  }
  const topics = build(state);
  if (topics.length === 0) {
    return (
      <section>
        {head}
        <p className="py-8 text-center text-muted-foreground">
          {state === "first-visit"
            ? "No topics yet. Add an interview or notes, and Sieve builds the first stories."
            : "Nothing to show. All topics are quiet."}
        </p>
      </section>
    );
  }
  return (
    <section>
      {head}
      <div className="grid gap-2">
        {topics.map((topic, i) => (
          <TopicCard key={topic.name} topic={topic} start={i === 0} />
        ))}
        <div className="rounded-[14px] border border-dashed border-border px-4 py-2.5 text-[13px] text-muted-foreground">
          Not sorted yet · 3 signals
        </div>
      </div>
    </section>
  );
}
