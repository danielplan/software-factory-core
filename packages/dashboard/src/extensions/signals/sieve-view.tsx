// Signals with Sieve: the title with the Sieve and Add buttons, the source
// chips, then what waits as one stack. While Sieve works it is one slim row,
// afterwards one line with what came of it. Under it the tickets: Next first,
// then the groups (sieve-things.tsx).

import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  messageOf,
  post,
  type SignalRow,
  type SignalsView,
} from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { ProblemBox } from "@/components/layout/problem-box";
import { KOBOLDS } from "@/lib/kobolds";

import { AddButton } from "./add-button";
import { InterviewRows } from "./interview-rows";
import { NewStack } from "./new-stack";
import { PutOnBoard } from "./put-on-board";
import { ReadyRow } from "./ready-row";
import { ResultRow } from "./result-row";
import { PillButton } from "./sieve-bits";
import { SievePanel } from "./sieve-panel";
import { Things } from "./sieve-things";
import { SourceChips } from "./source-chips";
import { arrangeWith } from "./use-arrange";
import { useHandOffAll } from "./use-hand-off-all";
import { WorkRow } from "./work-row";

const sieve = KOBOLDS.find((kobold) => kobold.id === "sorter");

function SieveHead({ right }: Readonly<{ right: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <header className="mb-4 flex flex-wrap items-center gap-2">
      <h1 className="m-0 min-w-0 flex-1 text-[22px] font-semibold tracking-[-0.01em]">
        {t("shell.pages.signals")}
      </h1>
      {right}
    </header>
  );
}

// The stack, the working row or the line with what came of the last round.
function Waiting({
  data,
  byId,
  onSaid,
}: Readonly<{
  data: SignalsView;
  byId: Map<string, SignalRow>;
  onSaid: (said: string) => void;
}>) {
  const { sorting } = data;
  // The round this result line was closed for.
  const [closed, setClosed] = useState<string | null>(null);
  if (sorting.sorting) return <WorkRow sorting={sorting} onSaid={onSaid} />;
  const waiting = new Set(sorting.unsorted);
  const news = data.signals.filter((one) => waiting.has(one.id));
  const go = () => {
    post("/api/kobble/signals/sort", {}).catch((error: unknown) => {
      onSaid(messageOf(error));
    });
  };
  const result = sorting.last.length > 0 && closed !== sorting.at;
  return (
    <>
      {result && (
        <ResultRow
          sorting={sorting}
          byId={byId}
          arrange={arrangeWith(onSaid)}
          onClose={() => {
            setClosed(sorting.at);
          }}
        />
      )}
      {(news.length > 0 || sorting.texts > 0) && (
        <NewStack signals={news} texts={sorting.texts} onGo={go} />
      )}
    </>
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
  const [panel, setPanel] = useState(false);
  const byId = new Map(data.signals.map((one) => [one.id, one]));
  const handAll = useHandOffAll(onSaid);
  const [asked, setAsked] = useState<string | null>(null);
  const shown = () => {
    setAsked(null);
  };
  const onTickets = sorting.groups.flatMap((group) =>
    group.signals.flatMap((id) => byId.get(id) ?? []),
  );
  return (
    <div className="mx-auto w-full max-w-[700px] min-w-0">
      <SieveHead
        right={
          <>
            {right}
            <PillButton
              tone="outline"
              onClick={() => {
                setPanel(true);
              }}
            >
              <KoboldHead size={18} hat={sieve?.hat} color={sieve?.color} />
              {t("signals.sieve.name")}
            </PillButton>
            <AddButton onClick={onAdd} />
          </>
        }
      />
      <SourceChips signals={onTickets} source={source} onPick={setSource} />
      {sorting.problem && (
        <ProblemBox title={t("signals.sieve.failed")} text={sorting.problem} />
      )}
      <InterviewRows interviews={data.interviews} sorting={sorting.sorting} />
      <Waiting data={data} byId={byId} onSaid={onSaid} />
      <ReadyRow
        sorting={sorting}
        onOpen={(id) => {
          // Its ticket may be of a source that is not picked.
          setSource(null);
          setAsked(id);
        }}
        onSaid={onSaid}
      />
      <PutOnBoard groups={sorting.groups} byId={byId} onSaid={onSaid} />
      <Things
        sorting={sorting}
        byId={byId}
        handAll={handAll}
        source={source}
        asked={asked}
        onShown={shown}
        onSaid={onSaid}
      />
      {below}
      <SievePanel sorting={sorting} open={panel} onOpenChange={setPanel} />
    </div>
  );
}
