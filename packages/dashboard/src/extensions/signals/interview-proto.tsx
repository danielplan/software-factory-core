// Prototype (made-up data): Signals as one list, like today's page, with
// more than the live app in it: interviews, notes, backlog, feedback board.
// States by address: ?state=empty | reading | nothing found | many.

import {
  Bug,
  ChevronDown,
  Compass,
  Rocket,
  X,
  FileText,
  Inbox,
  LoaderCircle,
  MessageSquareHeart,
  Mic,
  Plus,
  SquarePlus,
  StickyNote,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AddDialog } from "./add-dialog";
import { SieveFace } from "./sieve-bits";

type Kind = "bug" | "wish" | "feedback";
type Src = "interview" | "notes" | "backlog" | "app" | "board";
type Item = {
  id: string;
  title: string;
  kind: Kind;
  area: string;
  src: Src;
  from: string;
  count?: number;
  quote?: string;
  proposal?: string;
  card?: string;
  at: string;
};

const SRC: Record<Src, { label: string; icon: ReactNode; tone: string }> = {
  interview: {
    label: "Interviews",
    icon: <Mic />,
    tone: "bg-[#7a5af8]/12 text-[#6a47e0]",
  },
  notes: {
    label: "Notes",
    icon: <StickyNote />,
    tone: "bg-[#e9a23b]/15 text-[#a8690f]",
  },
  backlog: {
    label: "Backlog",
    icon: <Inbox />,
    tone: "bg-[#8a91a3]/15 text-[#5f6678]",
  },
  app: {
    label: "Live app",
    icon: <SquarePlus />,
    tone: "bg-source-app/10 text-source-app",
  },
  board: {
    label: "Feedback board",
    icon: <MessageSquareHeart />,
    tone: "bg-[#8b8ff0]/12 text-[#6366d8]",
  },
};

const KIND: Record<Kind, { word: string; tone: string }> = {
  bug: { word: "Bug", tone: "bg-type-bug/10 text-type-bug" },
  wish: { word: "Wish", tone: "bg-type-request/10 text-type-request" },
  feedback: {
    word: "Feedback",
    tone: "bg-type-feedback/10 text-type-feedback",
  },
};

const FOUND: Item[] = [
  {
    id: "g1",
    title: "Export is hard to find",
    kind: "feedback",
    area: "Reports",
    src: "interview",
    from: "Interview with Anna",
    quote: "I looked for the export for ten minutes. It was under the three dots.",
    at: "just now",
  },
  {
    id: "g2",
    title: "Dark mode for night shifts",
    kind: "wish",
    area: "Settings",
    src: "interview",
    from: "Interview with Anna + 2 board posts",
    count: 3,
    quote: "On the night shift the white screen hurts my eyes.",
    proposal: 'Merge with "Dark theme"?',
    at: "just now",
  },
  {
    id: "g3",
    title: "Login takes too long on the phone",
    kind: "bug",
    area: "Account",
    src: "interview",
    from: "Interview with Anna + Backlog #41",
    count: 2,
    quote: "Every morning I wait, then it asks me again.",
    card: "#41",
    at: "just now",
  },
];

const OTHERS: Item[] = [
  {
    id: "o1",
    title: "Invoice PDF cuts off long names",
    kind: "bug",
    area: "Invoices",
    src: "app",
    from: "6 reports from the live app",
    count: 6,
    at: "12 min ago",
  },
  {
    id: "o2",
    title: "Let customers pay in two parts",
    kind: "wish",
    area: "Payments",
    src: "notes",
    from: "workshop.txt + Backlog #38",
    count: 2,
    quote: "Several said they would pay half now, half later.",
    at: "yesterday",
  },
  {
    id: "o3",
    title: "Reminder emails are too many",
    kind: "feedback",
    area: "Notifications",
    src: "board",
    from: "Feedback board · 4 posts",
    count: 4,
    at: "1 h ago",
  },
];

const MORE: Item[] = [
  ["Search does not find old orders", "bug", "Orders", "backlog"],
  ["Wants a weekly summary email", "wish", "Reports", "board"],
  ["Table headers jump when scrolling", "bug", "Orders", "app"],
  ["Cannot undo a deleted draft", "feedback", "Orders", "notes"],
  ["Import from spreadsheet fails", "bug", "Import", "backlog"],
  ["Colours are hard to tell apart", "feedback", "Settings", "interview"],
].map(([title, kind, area, src], i) => ({
  id: `m${String(i)}`,
  title: title as string,
  kind: kind as Kind,
  area: area as string,
  src: src as Src,
  from: SRC[src as Src].label,
  at: "2 days ago",
}));

export function InterviewProto() {
  const [params] = useSearchParams();
  const state = params.get("state");
  const [reading, setReading] = useState(state === "reading");
  const [items, setItems] = useState<Item[]>(
    state === "empty" || state === "reading"
      ? []
      : state === "nothing found"
        ? OTHERS
        : state === "many"
          ? [...FOUND, ...OTHERS, ...MORE]
          : [...FOUND, ...OTHERS],
  );
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<Src | null>(null);
  const [said, say] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("Interview with Anna");
  const empty = state === "empty";
  const hasInterview =
    items.some((i) => i.src === "interview") || state === "nothing found";

  useEffect(() => {
    if (!reading || state === "reading") return;
    const timer = setTimeout(() => {
      setReading(false);
      setItems((all) => [...FOUND, ...all.filter((i) => i.src !== "interview")]);
    }, 1800);
    return () => {
      clearTimeout(timer);
    };
  }, [reading, state]);

  const done = (id: string, text: string) => {
    setItems((all) => all.filter((one) => one.id !== id));
    setOpen(null);
    say(text);
  };
  const shown = filter ? items.filter((i) => i.src === filter) : items;
  const counts = (s: Src) => items.filter((i) => i.src === s).length;

  return (
    <div className="mx-auto w-full max-w-[712px]">
      <header className="mb-3 flex flex-wrap items-baseline gap-2.5">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.01em]">
          Signals
        </h1>
        <span className="text-[14px] text-muted-foreground">
          {items.length} to decide
        </span>
        <span className="ml-auto text-[11.5px] text-muted-foreground">
          Made-up data
        </span>
      </header>

      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        {(Object.keys(SRC) as Src[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setFilter(filter === s ? null : s);
            }}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-panel pr-3 pl-1.5 text-[12.5px] font-medium",
              filter === s && "border-blue bg-picked",
            )}
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full [&_svg]:size-3",
                SRC[s].tone,
              )}
            >
              {SRC[s].icon}
            </span>
            {SRC[s].label}
            <span className="text-muted-foreground">{counts(s)}</span>
          </button>
        ))}
        <span className="ml-auto flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setAdding(true);
            }}
          >
            <Plus /> Add
          </Button>
        </span>
      </div>

      <div className="overflow-hidden rounded-[16px] border border-border bg-panel">
        <div className="flex items-center gap-[14px] border-b border-line-soft px-5 py-4 text-[13.5px] text-[#3a4050]">
          <SieveFace />
          {reading ? (
            <span aria-live="polite">
              Reading <b>{name}</b>…
            </span>
          ) : (
            <p className="m-0 flex-1">
              <b className="font-semibold text-foreground">
                {hasInterview && state !== "nothing found"
                  ? "Found 3 things in Interview with Anna."
                  : state === "nothing found"
                    ? "Nothing to act on in Interview with Anna."
                    : "Add an interview or notes."}
              </b>{" "}
              I sort what comes in by request.
            </p>
          )}
          {reading && (
            <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {shown.length === 0 && !reading && (
          <p className="m-0 px-5 py-12 text-center text-[13px] text-muted-foreground">
            {empty
              ? "No sources yet. Add notes or an interview, or connect one."
              : "Nothing to decide."}
          </p>
        )}

        <div className="divide-y divide-line-soft">
          {shown.map((g) => (
            <div
              key={g.id}
              className={cn("group", open === g.id && "bg-picked")}
            >
              <div className="relative flex items-start">
              <button
                type="button"
                onClick={() => {
                  setOpen(open === g.id ? null : g.id);
                }}
                className="flex min-w-0 flex-1 items-start gap-3 px-5 py-[14px] text-left"
              >
                <span
                  title={SRC[g.src].label}
                  className={cn(
                    "mt-0.5 grid size-[34px] flex-none place-items-center rounded-full [&_svg]:size-[17px]",
                    SRC[g.src].tone,
                  )}
                >
                  {SRC[g.src].icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="text-[14px] font-semibold">{g.title}</b>
                    <span
                      className={cn(
                        "inline-flex h-[22px] items-center rounded-full px-2.5 text-[11.5px] font-medium",
                        KIND[g.kind].tone,
                      )}
                    >
                      {KIND[g.kind].word}
                    </span>
                    {g.proposal && (
                      <span className="inline-flex h-[22px] items-center rounded-full bg-wash px-2.5 text-[11.5px] font-medium text-wash-foreground">
                        Sieve suggests
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] text-faint">
                    {g.area} · {g.from} · {g.at}
                  </span>
                </span>
                {g.count && g.count > 1 && (
                  <span className="mt-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface px-1.5 text-[11.5px] font-semibold text-muted-foreground">
                    {g.count}
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    "mt-1.5 size-4 flex-none text-faint transition-transform",
                    open === g.id && "rotate-180",
                  )}
                />
              </button>
              {open !== g.id && (
                <div className="absolute top-1/2 right-11 flex -translate-y-1/2 gap-1 rounded-lg bg-panel/95 p-0.5 opacity-0 shadow-card transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100">
                  {(
                    [
                      [
                        g.card ? `Add to ${g.card}` : "Hand off",
                        <Rocket key="h" />,
                        g.card
                          ? `Added to ${g.card} (made up)`
                          : "Handed off: about 25 minutes, goes to To do (made up)",
                      ],
                      [
                        "Explore",
                        <Compass key="e" />,
                        "Exploration opened (made up)",
                      ],
                      ["Dismiss", <X key="d" />, "Dismissed (made up)"],
                    ] as [string, ReactNode, string][]
                  ).map(([label, icon, text]) => (
                    <Button
                      key={label}
                      size="icon-xs"
                      variant="ghost"
                      title={label}
                      aria-label={label}
                      onClick={() => {
                        done(g.id, text);
                      }}
                    >
                      {icon}
                    </Button>
                  ))}
                </div>
              )}
              </div>

              {open === g.id && (
                <div className="px-5 pb-4 pl-[66px]">
                  {g.quote && (
                    <blockquote className="m-0 mb-3 rounded-lg border-l-[3px] border-[#7a5af8]/40 bg-card px-3 py-2 text-[13.5px] leading-[1.45] text-[#3a4050] italic">
                      “{g.quote}”
                      <span className="mt-0.5 flex items-center gap-1 text-[12px] text-faint not-italic">
                        <FileText className="size-3" /> {g.from}
                      </span>
                    </blockquote>
                  )}
                  {g.proposal && (
                    <div className="mb-3 flex items-center gap-2 rounded-lg bg-wash px-3 py-1.5 text-[12.5px] text-wash-foreground">
                      {g.proposal}
                      <span className="ml-auto flex gap-1.5">
                        <Button
                          size="xs"
                          variant="blue"
                          onClick={() => {
                            setItems((all) =>
                              all.map((one) =>
                                one.id === g.id
                                  ? {
                                      ...one,
                                      proposal: undefined,
                                      title: "Dark theme",
                                      count: 5,
                                    }
                                  : one,
                              ),
                            );
                            say("Merged with “Dark theme” (made up)");
                          }}
                        >
                          Yes
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setItems((all) =>
                              all.map((one) =>
                                one.id === g.id
                                  ? { ...one, proposal: undefined }
                                  : one,
                              ),
                            );
                          }}
                        >
                          No
                        </Button>
                      </span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        done(
                          g.id,
                          g.card
                            ? `Added to ${g.card} (made up)`
                            : "Handed off: about 25 minutes, goes to To do (made up)",
                        );
                      }}
                    >
                      {g.card ? `Add to ${g.card}` : "Hand off"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        done(g.id, "Exploration opened (made up)");
                      }}
                    >
                      Explore
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        done(g.id, "Dismissed (made up)");
                      }}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <AddDialog
        open={adding}
        onClose={() => {
          setAdding(false);
        }}
        onAdd={(what) => {
          setName(what);
          setReading(true);
        }}
      />

      {said && (
        <button
          type="button"
          onClick={() => {
            say(null);
          }}
          className="fixed bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-xl bg-primary px-4 py-2.5 text-[13px] text-primary-foreground shadow-lg"
        >
          {said}
        </button>
      )}
    </div>
  );
}
