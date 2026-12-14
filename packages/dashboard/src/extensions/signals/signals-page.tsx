// Signals: what the live app reported, typed by where it came from (bug,
// feature request, feedback). The new ones as a plain list that Sieve can
// go through (sieve-view.tsx). A signal's own address (/signals/<id>), and
// the feedback board's posts, show the list with the one picked beside it,
// with Fix, Explore (or Add to an exploration it is already about) and
// Dismiss. A handled signal leaves the list; it stays on
// its persona and, once explored, on its exploration. The header says when
// the live app was last read, with Sync now. On a phone the list and the
// picked signal are two screens, with a link back to the list.

import { Link, useNavigate } from "react-router";
import { ChevronLeft, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow, SignalsView } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";
import { cn } from "@/lib/utils";

import {
  Filter,
  SentDetail,
  type SentSignal,
  useSentSignals,
} from "./feedback-signals";
import { isSent, type Listed, signalPath, SignalList } from "./signal-list";
import { AllQuiet } from "./empty";
import { BeforeLaunch } from "./before-launch";
import { CARD, Head, Toast } from "@/components/page-bits";
import { SieveView } from "./sieve-view";
import { AddInterview } from "./add-interview";
import { SignalDetail } from "./signal-detail";
import { SyncNow } from "./sync-now";
import { useSignals } from "@/api/use-signals";
import { nextAfter, shownOf, syncLine } from "@/lib/signals-view";

export function SignalsPage({
  open,
  app,
}: Readonly<{ open: string | null; app: string }>) {
  const { data, problem } = useSignals();
  const [said, say] = useState<string | null>(null);
  const t = useTranslation().t;
  return (
    <>
      {problem && <ProblemBox title={t("signals.cannotRead")} text={problem} />}
      {data?.sync.problem && (
        <ProblemBox title={t("signals.syncFailed")} text={data.sync.problem} />
      )}
      {data && <Body data={data} app={app} open={open} onSaid={say} />}
      {said && (
        <Toast
          text={said}
          onOk={() => {
            say(null);
          }}
        />
      )}
    </>
  );
}

// The new signals with Sieve (sieve-view.tsx); a signal picked, or only
// the feedback board's posts, as the list with the one picked beside it.
function Body({
  data,
  app,
  open,
  onSaid,
}: Readonly<{
  data: SignalsView;
  app: string;
  open: string | null;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const now = new Date();
  const [adding, setAdding] = useState(false);
  const synced = data.sync.connected && (
    <Synced sync={data.sync} now={now} onSaid={onSaid} />
  );
  const { only, sent, filter } = useFeedbackFilter(data);
  const add = (
    <AddInterview open={adding} onOpenChange={setAdding} onSaid={onSaid} />
  );
  const going = data.interviews.some((one) => one.state !== "read");
  if (open === null && !only && (data.signals.length > 0 || going))
    return (
      <>
        {add}
        <SieveView
          data={data}
          now={now}
          right={synced}
          above={filter && <div className="mb-4">{filter}</div>}
          below={
            !data.sync.connected && (
              <div className="mt-4">
                <BeforeLaunch app={app} tests={data.tests} empty={false} />
              </div>
            )
          }
          onAdd={() => {
            setAdding(true);
          }}
          onSaid={onSaid}
        />
      </>
    );
  return (
    <>
      {add}
      <Head
        title={t("shell.pages.signals")}
        right={
          <>
            {synced}
            <AddButton
              onClick={() => {
                setAdding(true);
              }}
            />
          </>
        }
      />
      <Shown
        data={data}
        app={app}
        open={open}
        now={now}
        only={only}
        sent={sent}
        filter={filter}
        onSaid={onSaid}
      />
    </>
  );
}

function AddButton({ onClick }: Readonly<{ onClick: () => void }>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex cursor-pointer items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#2a3042]"
    >
      <Plus aria-hidden className="size-[15px]" strokeWidth={2.2} />
      {t("signals.add.button")}
    </button>
  );
}

// When the live app was last read, with Sync now.
function Synced({
  sync,
  now,
  onSaid,
}: Readonly<{
  sync: SignalsView["sync"];
  now: Date;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <>
      <span className="text-[12.5px] text-muted-foreground">
        {syncLine(sync, now, t)}
      </span>
      <SyncNow onSaid={onSaid} />
    </>
  );
}

// The feedback board's posts and what this person sent, with the filter
// that shows only them.
function useFeedbackFilter(data: SignalsView) {
  const [only, setOnly] = useState(false);
  const sent = useSentSignals();
  const feedback = data.signals.filter((one) => one.source === "feedback");
  const count = feedback.length + sent.length;
  const filter = count > 0 && (
    <Filter feedback={only} count={count} onPick={setOnly} />
  );
  return { only, sent, filter };
}

// A signal picked, or the feedback board's posts: the list with the one
// picked beside it; before launch, the personas in a test and, with no
// signal yet, where the first come from; after it, with none, that all is
// quiet.
function Shown({
  data,
  app,
  open,
  now,
  only,
  sent,
  filter,
  onSaid,
}: Readonly<{
  data: SignalsView;
  app: string;
  open: string | null;
  now: Date;
  only: boolean;
  sent: SentSignal[];
  filter: ReactNode;
  onSaid: (said: string) => void;
}>) {
  const feedback = data.signals.filter((one) => one.source === "feedback");
  const before = !data.sync.connected && (
    <BeforeLaunch
      app={app}
      tests={data.tests}
      empty={data.signals.length + sent.length === 0}
    />
  );
  if (data.signals.length + sent.length > 0)
    return (
      <div className="grid gap-4">
        {filter}
        <Board
          signals={only ? feedback : data.signals}
          sent={sent}
          open={open}
          now={now}
          onSaid={onSaid}
        />
        {before}
      </div>
    );
  return before || <AllQuiet app={app} sync={data.sync} now={now} />;
}

// The new signals, and the one picked beside them (on a phone, instead of
// them).
function Board({
  signals,
  sent,
  open,
  now,
  onSaid,
}: Readonly<{
  signals: SignalRow[];
  sent: SentSignal[];
  open: string | null;
  now: Date;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const navigate = useNavigate();
  // One list, newest first: the signals and what this person sent, mixed by
  // time.
  const all: Listed[] = [...sent, ...signals].sort(
    (a, b) => Date.parse(b.at) - Date.parse(a.at),
  );
  const shown = shownOf(all, open);
  const picked = open !== null && shown?.id === open;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[430px_minmax(0,1fr)]">
      <div className={cn(picked && "max-lg:hidden")}>
        <SignalList all={all} shown={shown?.id ?? null} />
      </div>
      <div className={cn("grid gap-3.5", !picked && "max-lg:hidden")}>
        <Link
          to={signalPath(null)}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue lg:hidden"
        >
          <ChevronLeft aria-hidden className="size-[15px]" strokeWidth={2.2} />
          {t("shell.pages.signals")}
        </Link>
        {shown && isSent(shown) && <SentDetail one={shown} />}
        {shown && !isSent(shown) ? (
          <SignalDetail
            key={shown.id}
            signal={shown}
            now={now}
            onDone={(text) => {
              void navigate(signalPath(nextAfter(all, shown.id)));
              onSaid(text);
            }}
            onFailed={onSaid}
          />
        ) : (
          !shown && (
            <p
              className={cn(
                CARD,
                "p-[50px] text-center text-[13px] text-muted-foreground",
              )}
            >
              {t("signals.noneNew")}
            </p>
          )
        )}
      </div>
    </div>
  );
}
