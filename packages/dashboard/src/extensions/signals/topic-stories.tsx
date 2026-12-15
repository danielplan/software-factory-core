// Prototype (X-36): Sieve's issues on the Signals page, a plain list: a title,
// a short description, where the signals came from. The issues below are made
// up, to show how the page would look; ?state=empty|first-visit|busy|
// long-values|service-failing|slow-load shows the other states.

import { useEffect, useState } from "react";

type Kind = "User words" | "Team note" | "Test finding" | "App event";
type Signal = { kind: Kind; words: string; where: string };
type Issue = {
  title: string;
  about: string;
  fresh?: number;
  signals: Signal[];
};

const BASE: Issue[] = [
  {
    title: "The setup step is unclear",
    about: "New teams get stuck on step 2 of the setup and do not know what to click. A checklist is being considered.",
    fresh: 2,
    signals: [
      { kind: "User words", words: "I didn't know what to click.", where: "Talk with Mira, 12:40" },
      { kind: "App event", words: "Setup wizard failed on step 2.", where: "Error #84" },
      { kind: "Test finding", words: "Persona could not finish setup and left.", where: "Test T-12" },
      { kind: "Team note", words: "Add a checklist to the first screen.", where: "Backlog #31" },
    ],
  },
  {
    title: "Cards are hard to find on the board",
    about: "People scroll to find a card and nobody uses the search. Search or a filter is still open.",
    fresh: 2,
    signals: [
      { kind: "User words", words: "I scrolled for a minute to find my card.", where: "Talk with Jonas, 08:12" },
      { kind: "App event", words: "Board opened 14 times, search used 0 times.", where: "Usage, last 7 days" },
      { kind: "Test finding", words: "Persona gave up looking for a card in Done.", where: "Test T-19" },
    ],
  },
  {
    title: "New teams do not see the example company",
    about: "Teams do not know there is a demo to look at. Showing Acme right after sign-up is proposed.",
    signals: [
      { kind: "User words", words: "Is there a demo I can look at?", where: "Talk with Mira, 21:05" },
      { kind: "Team note", words: "Show Acme right after sign-up.", where: "Retrospective, week 48" },
    ],
  },
  {
    title: "Builds fail without saying why",
    about: "When a build stops, the card does not say what went wrong. A one-line reason is agreed.",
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

const kinds = (issue: Issue) =>
  [...new Set(issue.signals.map((one) => one.kind))].join(" · ");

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
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="text-[14.5px] font-medium">{issue.title}</span>
            {issue.fresh && (
              <span className="rounded-full bg-wash px-2 py-px text-[11.5px] font-semibold text-blue">
                +{issue.fresh} new
              </span>
            )}
          </span>
          <span className="block text-[13px] text-muted-foreground">{issue.about}</span>
          <span className="block text-[12px] text-label">
            {issue.signals.length} signals · {kinds(issue)}
          </span>
        </button>
        <button type="button" className="cursor-pointer rounded-full border border-border bg-panel px-3 py-1 text-[12.5px] font-medium">
          Explore
        </button>
        <button type="button" className="cursor-pointer rounded-full bg-primary px-3 py-1 text-[12.5px] font-medium text-primary-foreground">
          Hand off
        </button>
      </div>
      {open && (
        <div className="grid gap-1.5 border-t border-border px-4 py-3">
          {issue.signals.map((one) => (
            <p key={one.words + one.where} className="m-0 text-[13px]">
              “{one.words}”
              <span className="block text-[12px] text-muted-foreground">
                {one.kind} · {one.where}
              </span>
            </p>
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

  const head = <h2 className="mt-6 mb-2.5 text-[13px] font-semibold text-label">Issues</h2>;
  if (state === "service-failing") {
    return (
      <section>
        {head}
        <p className="rounded-[12px] border border-border bg-panel p-4 text-[13.5px]">
          Sieve could not read the issues. What was there is kept. Try again in a moment.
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
          No issues yet. Add an interview or notes, and Sieve lists what it finds.
        </p>
      </section>
    );
  }
  return (
    <section>
      {head}
      <div className="grid gap-2">
        {issues.map((issue) => (
          <IssueRow key={issue.title} issue={issue} />
        ))}
      </div>
    </section>
  );
}
