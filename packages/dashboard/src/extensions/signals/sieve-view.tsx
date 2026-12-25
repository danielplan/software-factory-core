// Signals with Sieve: the title line with Hand off N bugs and Add interviews
// or notes at its right end, the filter chips under it; the new signals as
// one stack with Sieve in it (not a list), which goes through them when
// asked; once it has, what it made of them as signals in folding topic
// groups (sieve-things.tsx). Signals that come in after that are the same
// stack above the topics, and Sieve goes through only those when asked,
// adding them among the signals. No counts above the filters.

import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  messageOf,
  post,
  type SignalRow,
  type SignalsView,
} from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";

import { AddButton } from "./add-button";
import { HandOffAll } from "./hand-off-all";
import { PutOnBoard } from "./put-on-board";
import { InterviewRows } from "./interview-rows";
import { NewStack } from "./new-stack";
import { SourceChips } from "./source-chips";
import { Things } from "./sieve-things";
import { onlyFrom } from "./thing-groups";
import { useHandOffAll } from "./use-hand-off-all";

// Whether what Sieve made of them is there to show: gone through once,
// and something to show.
const hasThings = (sorting: SignalsView["sorting"]) =>
  sorting.at !== null && (sorting.groups.length > 0 || sorting.done.length > 0);

function SieveHead({ right }: Readonly<{ right: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <header className="mb-3 flex flex-wrap items-baseline gap-2.5">
      <h1 className="m-0 text-[22px] font-semibold tracking-[-0.01em]">
        {t("shell.pages.signals")}
      </h1>
      <span className="ml-auto flex items-baseline gap-2.5">{right}</span>
    </header>
  );
}

export function SieveView({
  data,
  right,
  below,
  onAdd,
  onSaid,
}: Readonly<{
  data: SignalsView;
  // The live app's sync line, when there is one.
  right?: ReactNode;
  // What the page says under it (before launch: the personas in a test).
  below?: ReactNode;
  // Opens the popup that puts something in for Sieve to read.
  onAdd: () => void;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const { sorting } = data;
  const [source, setSource] = useState<SignalRow["source"] | null>(null);
  const sorted = hasThings(sorting);
  const go = () => {
    post("/api/kobble/signals/sort", {}).catch((error: unknown) => {
      onSaid(messageOf(error));
    });
  };
  // The stack: every new signal before the first time, after it only the
  // ones that came in since.
  const byId = new Map(data.signals.map((one) => [one.id, one]));
  // Only a bug is handed off; everything else is explored first.
  const bugs = onlyFrom(sorting.groups, byId, source).filter(
    (group) => group.type === "bug",
  );
  // The ones already being worked on are not sent again.
  const taken = new Set(sorting.working.map((one) => one.id));
  const free = bugs.filter((group) => !taken.has(group.id));
  const handAll = useHandOffAll(
    free.map((group) => group.id),
    onSaid,
  );
  const waiting = new Set(sorting.unsorted);
  const news = sorted
    ? data.signals.filter((one) => waiting.has(one.id))
    : data.signals;
  return (
    <div className="mx-auto w-full max-w-[712px] min-w-0">
      <SieveHead
        right={
          <>
            {right}
            <HandOffAll bugs={handAll.busy ? bugs : free} all={handAll} />
            <AddButton onClick={onAdd} />
          </>
        }
      />
      <SourceChips
        signals={sorted ? data.signals : []}
        source={source}
        onPick={setSource}
      />
      {sorting.problem && (
        <ProblemBox title={t("signals.sieve.failed")} text={sorting.problem} />
      )}
      <InterviewRows interviews={data.interviews} />
      {news.length > 0 && (
        <NewStack signals={news} reading={sorting.sorting} onGo={go} />
      )}
      <PutOnBoard groups={sorting.groups} byId={byId} onSaid={onSaid} />
      {sorted && (
        <Things
          sorting={sorting}
          byId={byId}
          waiting={news.length > 0}
          handingOff={handAll.going}
          source={source}
          onSaid={onSaid}
        />
      )}
      {below}
    </div>
  );
}
