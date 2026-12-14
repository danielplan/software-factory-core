// Prototype (made-up data): Signals as the one place to decide. A sources
// row, an uploaded interview that Sieve read, and the groups it found in it.
// States by address: ?state=empty | reading | nothing found | many.

import { FileText, LoaderCircle, Mic, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CARD } from "@/components/page-bits";

type Kind = "bug" | "wish" | "feedback";
type Group = {
  id: string;
  title: string;
  kind: Kind;
  area: string;
  from: string[];
  proposal?: string;
  card?: string;
};

const KIND: Record<Kind, string> = {
  bug: "bg-[#e5484d]/10 text-[#e5484d]",
  wish: "bg-[#3156d8]/10 text-[#3156d8]",
  feedback: "bg-[#e9a23b]/15 text-[#a8690f]",
};

const SOURCES = [
  { name: "Backlog", last: "5 min ago", count: 4, on: true },
  { name: "Live app", last: "12 min ago", count: 2, on: true },
  { name: "Feedback board", last: "1 h ago", count: 3, on: true },
  { name: "Interviews", last: "just now", count: 1, on: true },
];

const INTERVIEW = "Interview with Anna (made up)";

const FOUND: Group[] = [
  {
    id: "g1",
    title: "Export is hard to find",
    kind: "feedback",
    area: "Reports",
    from: [INTERVIEW],
  },
  {
    id: "g2",
    title: "Dark mode for night shifts",
    kind: "wish",
    area: "Settings",
    from: [INTERVIEW, "Feedback board · 2 posts"],
    proposal: 'Merge with "Dark theme"?',
  },
  {
    id: "g3",
    title: "Login takes too long on the phone",
    kind: "bug",
    area: "Account",
    from: [INTERVIEW, "Backlog · #41"],
    card: "#41",
  },
];

const OTHERS: Group[] = [
  {
    id: "o1",
    title: "Invoice PDF cuts off long names",
    kind: "bug",
    area: "Invoices",
    from: ["Live app · 6 reports"],
  },
  {
    id: "o2",
    title: "Let customers pay in two parts",
    kind: "wish",
    area: "Payments",
    from: ["Backlog · #38", "Notes · workshop.txt"],
  },
];

const MANY: Group[] = Array.from({ length: 9 }, (_, i) => ({
  id: `m${String(i)}`,
  title: [
    "Search does not find old orders",
    "Notifications arrive twice",
    "Wants a weekly summary email",
    "Table headers jump when scrolling",
    "Cannot undo a deleted draft",
    "Needs a shortcut for new order",
    "Colours are hard to tell apart",
    "Import from spreadsheet fails",
    "Wants to rename a team",
  ][i] as string,
  kind: (["bug", "bug", "wish", "bug", "feedback", "wish", "feedback", "bug", "wish"] as Kind[])[i] as Kind,
  area: ["Orders", "Account", "Reports", "Orders", "Orders", "Orders", "Settings", "Import", "Teams"][i] as string,
  from: [["Backlog · #" + String(50 + i)][0] as string],
}));

export function InterviewProto() {
  const [params] = useSearchParams();
  const state = params.get("state");
  const [reading, setReading] = useState(state === "reading");
  const [uploaded, setUploaded] = useState(
    state !== "empty" && state !== "reading",
  );
  const [groups, setGroups] = useState<Group[]>(
    state === "empty" || state === "reading" || state === "nothing found"
      ? state === "empty" || state === "reading"
        ? []
        : OTHERS
      : state === "many"
        ? [...FOUND, ...OTHERS, ...MANY]
        : [...FOUND, ...OTHERS],
  );
  const [said, say] = useState<string | null>(null);

  useEffect(() => {
    if (!reading || state === "reading") return;
    const timer = setTimeout(() => {
      setReading(false);
      setUploaded(true);
      setGroups((all) => [...FOUND, ...all]);
    }, 1800);
    return () => {
      clearTimeout(timer);
    };
  }, [reading, state]);

  const nothing = state === "nothing found";
  const drop = (id: string, text: string) => {
    setGroups((all) => all.filter((one) => one.id !== id));
    say(text);
  };

  return (
    <div className="mx-auto w-full max-w-[712px]">
      <header className="mb-3 flex flex-wrap items-baseline gap-2.5">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.01em]">
          Signals
        </h1>
        <span className="text-[14px] text-muted-foreground">
          {groups.length === 0
            ? "Nothing to decide"
            : `${String(groups.length)} to decide`}
        </span>
        <span className="ml-auto text-[11.5px] text-muted-foreground">
          Made-up data
        </span>
      </header>

      <div className={`${CARD} mb-4 px-4 py-3`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {(state === "empty" ? [] : SOURCES).map((s) => (
            <label
              key={s.name}
              className="flex items-center gap-2 text-[12.5px]"
            >
              <Switch defaultChecked={s.on} />
              <span className="font-medium">{s.name}</span>
              <span className="text-muted-foreground">
                {s.count} · {s.last}
              </span>
            </label>
          ))}
          {state === "empty" && (
            <span className="text-[12.5px] text-muted-foreground">
              No sources yet. Add notes or an interview, or connect one.
            </span>
          )}
          <span className="ml-auto flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReading(true);
                setUploaded(false);
              }}
            >
              <Plus /> Add
            </Button>
            <Button size="sm" variant="outline">
              Connect
            </Button>
          </span>
        </div>
      </div>

      {reading && (
        <div className={`${CARD} mb-3 flex items-center gap-3 px-4 py-3.5`}>
          <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
          <div className="text-[13px]">
            <b>{INTERVIEW}</b>
            <div className="text-muted-foreground">Sieve is reading it…</div>
          </div>
        </div>
      )}

      {uploaded && !reading && (
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-wash px-4 py-3 text-[13px]">
          <Mic className="size-4 text-wash-foreground" />
          <div>
            <b>{INTERVIEW}</b>
            <div className="text-muted-foreground">
              {nothing
                ? "Sieve found nothing to act on in it"
                : "Sieve found 3 things in it"}
            </div>
          </div>
        </div>
      )}

      {groups.length === 0 && !reading && (
        <p className={`${CARD} p-12 text-center text-[13px] text-muted-foreground`}>
          Nothing to decide. Add an interview or notes and Sieve will read them.
        </p>
      )}

      <div className="grid gap-3">
        {groups.map((g) => (
          <div key={g.id} className={`${CARD} px-4 py-3.5`}>
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-[14px]">{g.title}</b>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${KIND[g.kind]}`}
              >
                {g.kind}
              </span>
              <span className="text-[12px] text-muted-foreground">
                {g.area}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[12px] text-muted-foreground">
              {g.from.map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1 rounded-md bg-surface px-1.5 py-0.5"
                >
                  <FileText className="size-3" /> {f}
                </span>
              ))}
            </div>
            {g.proposal && (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-wash px-3 py-1.5 text-[12.5px] text-wash-foreground">
                Sieve suggests: {g.proposal}
                <span className="ml-auto flex gap-1.5">
                  <Button
                    size="xs"
                    variant="blue"
                    onClick={() => {
                      drop(g.id, "Merged (made up)");
                    }}
                  >
                    Yes
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setGroups((all) =>
                        all.map((one) =>
                          one.id === g.id ? { ...one, proposal: undefined } : one,
                        ),
                      );
                    }}
                  >
                    No
                  </Button>
                </span>
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  drop(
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
                  drop(g.id, "Exploration opened (made up)");
                }}
              >
                Explore
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  drop(g.id, "Dismissed (made up)");
                }}
              >
                Dismiss
              </Button>
            </div>
          </div>
        ))}
      </div>

      {said && (
        <button
          type="button"
          onClick={() => {
            say(null);
          }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-primary px-4 py-2.5 text-[13px] text-primary-foreground shadow-lg"
        >
          {said}
        </button>
      )}
    </div>
  );
}
