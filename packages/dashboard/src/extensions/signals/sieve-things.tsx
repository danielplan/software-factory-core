// What Sieve made of the new signals: the signals in folding groups, one per
// topic (thing-group.tsx), each signal a small card of its own
// (thing-row.tsx); signals from before topics sit in "Not sorted yet", last.
// Under them, Done: a row per signal, the last first, with where it went.
// Hand off N bugs, for the whole page, is in the title line (hand-off-all.tsx).

import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortingView } from "@/api/schemas/signals";

import { DoneList } from "./sieve-done";
import { ThingGroup } from "./thing-group";
import { onlyFrom, topicsOf } from "./thing-groups";
import { ThingRow } from "./thing-row";

export function Things({
  sorting,
  byId,
  waiting,
  handingOff,
  source,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  // New signals wait above, not gone through yet.
  waiting: boolean;
  // The ids of the signals being handed off with Hand off N bugs.
  handingOff: readonly string[];
  // Only the signals with a quote from this source, when one is picked.
  source: SignalRow["source"] | null;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const { groups } = sorting;
  const shown = onlyFrom(groups, byId, source);
  return (
    <>
      {groups.length === 0 && !waiting && (
        <p className="py-10 text-center text-muted-foreground">
          {t("signals.sieve.allDone")}
        </p>
      )}
      {topicsOf(shown).map((topic) => (
        <ThingGroup
          key={topic.name ?? ""}
          title={topic.name ?? t("signals.sieve.notSorted")}
        >
          {topic.groups.map((group) => (
            <ThingRow
              key={group.id}
              group={group}
              signals={group.signals.flatMap((id) => byId.get(id) ?? [])}
              planning={sorting.planning.includes(group.id)}
              leaving={handingOff.includes(group.id)}
              onSaid={onSaid}
            />
          ))}
        </ThingGroup>
      ))}
      <DoneList done={sorting.done} />
    </>
  );
}
