// Prototype (X-36): Sieve's issues on the Signals page, a plain list: a title,
// a short description, where the signals came from. The issues below are made
// up, to show how the page would look; ?state=empty|first-visit|busy|
// long-values|service-failing|slow-load shows the other states.

import { useEffect, useState } from "react";

import { Bug, Lightbulb, MessageSquareHeart } from "lucide-react";

import type { SignalRow } from "@/api/client";
import { SourceIcon } from "@/components/page-bits";

import { Icon } from "./sieve-bits";
import { ThingGroup } from "./thing-group";

type Kind = "User words" | "Team note" | "Test finding" | "App event";
type Signal = { kind: Kind; words: string; where: string };
type Issue = {
  topic: string;
  title: string;
  about: string;
  // A bug is clear enough to hand off; everything else is explored first.
  bug?: boolean;
  // What kind of change it is; a bug is also what can be handed off.
  type: "bug" | "wish" | "feedback";
  // The longer explanation, free text: the agent decides what to say and how.
  detail: string;
  signals: Signal[];
};

const BASE: Issue[] = [
  {
    topic: "Getting started",
    title: "The setup step is unclear",
    type: "feedback",
    detail: "Teams reach step 2 of the setup and stop: the screen does not say what to click, so some leave before they see a prototype. Four sources agree: a user in a talk, the setup wizard's error log, a persona test and a backlog note. The persona test also skipped the checklist that is being considered. Decide what the first screen should say, then try the checklist with the persona that left.",
    about: "New teams get stuck on step 2 of the setup and do not know what to click. A checklist is being considered.",
    signals: [
      { kind: "User words", words: "I didn't know what to click.", where: "Talk with Mira, 12:40" },
      { kind: "App event", words: "Setup wizard failed on step 2.", where: "Error #84" },
      { kind: "Test finding", words: "Persona could not finish setup and left.", where: "Test T-12" },
      { kind: "Team note", words: "Add a checklist to the first screen.", where: "Backlog #31" },
    ],
  },
  {
    topic: "Board",
    title: "Cards are hard to find on the board",
    type: "feedback",
    detail: "People scroll through every column to find one card, and the search is never used. A user said it took a minute, the usage shows 14 board visits and no search, and a persona gave up looking in Done. Explore search against a filter before building either.",
    about: "People scroll to find a card and nobody uses the search. Search or a filter is still open.",
    signals: [
      { kind: "User words", words: "I scrolled for a minute to find my card.", where: "Talk with Jonas, 08:12" },
      { kind: "App event", words: "Board opened 14 times, search used 0 times.", where: "Usage, last 7 days" },
      { kind: "Test finding", words: "Persona gave up looking for a card in Done.", where: "Test T-19" },
    ],
  },
  {
    topic: "Getting started",
    title: "The setup wizard crashes on step 2",
    type: "bug",
    detail: "The wizard shows an error and a blank page after step 2 when a team picks a second repository. Every team that adds two repositories hits it, so it blocks the first prototype for them. Clear enough to build: hand it off with the error and the persona test attached.",
    about: "The wizard stops with an error when a team picks a second repository.",
    bug: true,
    signals: [
      { kind: "App event", words: "Setup wizard failed on step 2.", where: "Error #84" },
      { kind: "Test finding", words: "Persona saw a blank page after step 2.", where: "Test T-12" },
    ],
  },
  {
    topic: "Getting started",
    title: "New teams do not see the example company",
    type: "wish",
    detail: "Teams do not know there is a demo company to look at, so they start from an empty page. One user asked for a demo and the team already proposed showing Acme after sign-up. Explore where and when to show Acme, and whether a team can hide it later.",
    about: "Teams do not know there is a demo to look at. Showing Acme right after sign-up is proposed.",
    signals: [
      { kind: "User words", words: "Is there a demo I can look at?", where: "Talk with Mira, 21:05" },
      { kind: "Team note", words: "Show Acme right after sign-up.", where: "Retrospective, week 48" },
    ],
  },
  {
    topic: "Builds",
    title: "Builds fail without saying why",
    type: "bug",
    detail: "When a build stops, the card shows no reason, so the team has to dig for the cause. The error log shows a build stopped for a missing browser, and the team already agreed a one-line reason should show. Clear enough to build: show the reason on the card in one line.",
    about: "When a build stops, the card does not say what went wrong. A one-line reason is agreed.",
    bug: true,
    signals: [
      { kind: "App event", words: "Build stopped: no browser installed.", where: "Error #77" },
      { kind: "Team note", words: "Say in one line what went wrong.", where: "Backlog #40" },
    ],
  },
];

const LONG =
  "I opened the page on my laptop at the end of a very long day, looked at every single column twice, and still could not tell which card was the one my colleague had told me about on the phone that morning.";

function build(state: string): Issue[] {
  if (state === "empty" || state === "first-visit") return [];
  if (state === "busy") {
    return Array.from({ length: 40 }, (_, i) => ({
      ...BASE[i % BASE.length],
      title: i < BASE.length ? BASE[i].title : `${BASE[i % BASE.length].title} (${i})`,
    }));
  }
  if (state === "long-values") {
    return BASE.map((one, i) =>
      i === 0
        ? {
            ...one,
            title: `${one.title}, and nobody on the team could say for sure where people got stuck first`,
            about: `${one.about} ${LONG}`,
            signals: one.signals.map((s) => ({ ...s, words: LONG })),
          }
        : one,
    );
  }
  return BASE;
}

// The page's own source icon for each kind of signal.
const sourceOf = (one: Signal): SignalRow["source"] => {
  if (one.kind === "User words") return "interview";
  if (one.kind === "Team note") return "note";
  if (one.kind === "Test finding") return "test";
  return one.where.startsWith("Usage") ? "usage" : "errors";
};

const TYPE_LOOK = {
  bug: { icon: Bug, tone: "bg-type-bug/10 text-type-bug", label: "Bug" },
  wish: { icon: Lightbulb, tone: "bg-type-request/10 text-type-request", label: "Wish" },
  feedback: { icon: MessageSquareHeart, tone: "bg-type-feedback/10 text-type-feedback", label: "Feedback" },
} as const;

function TypeIcon({ type }: Readonly<{ type: Issue["type"] }>) {
  const { icon: Glyph, tone, label } = TYPE_LOOK[type];
  return (
    <span title={label} role="img" aria-label={label} className={"grid size-[30px] place-items-center rounded-full " + tone}>
      <Glyph aria-hidden strokeWidth={2} className="size-[15px]" />
    </span>
  );
}

function IssueRow({ issue }: Readonly<{ issue: Issue }>) {
  const [open, setOpen] = useState(false);
  return (
    <article className="overflow-hidden rounded-[14px] border border-border bg-panel">
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          <span className="mt-0.5 flex-none">
            <TypeIcon type={issue.type} />
          </span>
            ))}
          </span>
          <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="text-[14.5px] font-medium">{issue.title}</span>
          </span>
          <span className="block text-[13px] text-muted-foreground">{issue.about}</span>
          </span>
        </button>
        <button type="button" title="Explore" aria-label="Explore" className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-panel px-2.5 text-[12.5px] font-medium hover:bg-hover">
          <Icon name="explore" />
          <span className="max-sm:hidden">Explore</span>
        </button>
        {issue.bug && (<button type="button" title="Hand off" aria-label="Hand off" className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-secondary px-2.5 text-[12.5px] font-medium hover:bg-[#e7e8ee]">
          <Icon name="handoff" />
          <span className="max-sm:hidden">Hand off</span>
        </button>)}
      </div>
      {open && (
        <div className="grid gap-2 border-t border-border px-4 py-3">
          <p className="m-0 text-[13px] whitespace-pre-line">{issue.detail}</p>
          <p className="m-0 mt-1 text-[12px] font-semibold text-label">What we heard</p>
          {issue.signals.map((one) => (
            <div key={one.words + one.where} className="flex items-start gap-2.5 text-[13px]">
              <SourceIcon source={sourceOf(one)} size={22} />
              <p className="m-0 min-w-0">
                “{one.words}”
                <span className="block text-[12px] text-muted-foreground">
                  {one.kind} · {one.where}
                </span>
              </p>
            </div>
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

  const head = <h2 className="sr-only">Signals</h2>;
  if (state === "service-failing") {
    return (
      <section>
        {head}
        <p className="rounded-[12px] border border-border bg-panel p-4 text-[13.5px]">
          Sieve could not read the signals. What was there is kept. Try again in a moment.
        </p>
      </section>
    );
  }
  if (!ready) {
    return (
      <section>
        {head}
        <p className="py-8 text-center text-muted-foreground">Sieve is reading…</p>
      </section>
    );
  }
  const issues = build(state);
  if (issues.length === 0) {
    return (
      <section>
        {head}
        <p className="py-8 text-center text-muted-foreground">
          No signals yet. Add an interview or notes, and Sieve lists what needs to change.
        </p>
      </section>
    );
  }
  return (
    <section>
      {head}
      {[...new Set(issues.map((one) => one.topic))].map((topic) => (
        <ThingGroup key={topic} title={topic}>
          {issues
            .filter((one) => one.topic === topic)
            .map((issue) => (
              <IssueRow key={issue.title} issue={issue} />
            ))}
        </ThingGroup>
      ))}
    </section>
  );
}

// The one button for the whole page, beside Add interviews or notes.
export function HandOffAll() {
  const state = new URLSearchParams(window.location.search).get("state") ?? "everyday";
  if (state === "service-failing" || state === "slow-load") return null;
  const bugs = build(state).filter((one) => one.bug).length;
  if (bugs < 2) return null;
  return (
    <button
      type="button"
      className="inline-flex h-8 cursor-pointer items-center gap-1.5 self-center rounded-full bg-secondary px-3 text-[12.5px] font-medium hover:bg-[#e7e8ee]"
    >
      <Icon name="handoff" />
      Hand off {bugs} bugs
    </button>
  );
}
