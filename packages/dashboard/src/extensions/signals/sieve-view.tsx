// Signals with Sieve: under the title, the filter chips with Add interviews
// or notes beside them; the new signals as one stack with Sieve in it (not a
// list), which goes through them when asked; once it has, what it made of
// them as cards in two folding groups (sieve-things.tsx). Signals that come
// in after that are the same stack above the cards, and Sieve goes through
// only those when asked, adding them among the things. No counts above the
// filters.

import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  messageOf,
  post,
  type SignalRow,
  type SignalsView,
} from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";

import { InterviewRows } from "./interview-rows";
import { NewStack } from "./new-stack";
import { SourceChips } from "./source-chips";
import { Things } from "./sieve-things";
import { TopicStories } from "./topic-stories";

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
  const waiting = new Set(sorting.unsorted);
  const news = sorted
    ? data.signals.filter((one) => waiting.has(one.id))
    : data.signals;
  return (
    <div className="mx-auto w-full max-w-[712px] min-w-0">
      <SieveHead right={right} />
      <SourceChips
        signals={sorted ? data.signals : []}
        source={source}
        onPick={setSource}
        onAdd={onAdd}
      />
      {sorting.problem && (
        <ProblemBox title={t("signals.sieve.failed")} text={sorting.problem} />
      )}
      <InterviewRows interviews={data.interviews} />
      {news.length > 0 && (
        <NewStack signals={news} reading={sorting.sorting} onGo={go} />
      )}
      <TopicStories />
      {sorted && (
        <Things
          sorting={sorting}
          byId={new Map(data.signals.map((one) => [one.id, one]))}
          waiting={news.length > 0}
          source={source}
          onSaid={onSaid}
        />
      )}
      {below}
    </div>
  );
}
