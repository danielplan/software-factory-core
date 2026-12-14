// What Sieve made of the new signals: Sieve's line, then one list, the most
// urgent first, a row per thing (thing-row.tsx) that opens in place. Under
// it, Done: a row per thing, the last first, with where it went.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type SignalRow } from "@/api/client";
import type { SortGroup, SortingView } from "@/api/schemas/signals";

import { Icon, PillButton, SieveFace } from "./sieve-bits";
import { DoneList, SieveSaid } from "./sieve-done";
import { ThingRow } from "./thing-row";

export function Things({
  sorting,
  byId,
  waiting,
  source,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  // New signals wait above, not gone through yet.
  waiting: boolean;
  // Only the things with a signal from this source, when one is picked.
  source: SignalRow["source"] | null;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const { groups } = sorting;
  const [all, setAll] = useState(false);
  const signals = groups.reduce((all, one) => all + one.signals.length, 0);
  const shown = groups.filter(
    (group) => source === null || fromSource(group, byId, source),
  );
  const ready = shown.filter(
    (group) =>
      group.kind === "handoff" &&
      group.plan !== null &&
      !sorting.planning.includes(group.id),
  );
  const handAll = () => {
    setAll(true);
    Promise.all(
      ready.map((group) =>
        post("/api/kobble/signals/group/handoff", { group: group.id }),
      ),
    ).then(
      () => {
        setAll(false);
      },
      (error: unknown) => {
        setAll(false);
        onSaid(messageOf(error));
      },
    );
  };
  return (
    <>
      {groups.length === 0 ? (
        !waiting && (
          <p className="py-10 text-center text-muted-foreground">
            {t("signals.sieve.allDone")}
          </p>
        )
      ) : (
        <>
          <div className="mb-3 flex items-start gap-3">
            <SieveFace />
            <p className="mt-1 mb-0 text-[14px] text-[#3a4050]">
              <b className="font-semibold text-foreground">
                {t("signals.sieve.name")}
              </b>
              {" · "}
              <SieveSaid groups={groups} signals={signals} />
            </p>
            {ready.length > 1 && (
              <span className="ml-auto animate-thing-in">
                <PillButton dark busy={all} onClick={handAll}>
                  <Icon name="handoff" />
                  {t("signals.sieve.handOffAll", { count: ready.length })}
                </PillButton>
              </span>
            )}
          </div>
          <div className="overflow-hidden rounded-[16px] border border-border bg-panel">
            {shown.map((group) => (
              <ThingRow
                key={group.id}
                group={group}
                signals={group.signals.flatMap((id) => byId.get(id) ?? [])}
                planning={sorting.planning.includes(group.id)}
                onSaid={onSaid}
              />
            ))}
          </div>
        </>
      )}
      <DoneList done={sorting.done} />
    </>
  );
}

const fromSource = (
  group: SortGroup,
  byId: Map<string, SignalRow>,
  source: SignalRow["source"],
) => group.signals.some((id) => byId.get(id)?.source === source);
