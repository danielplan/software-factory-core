// What Sieve made of the new signals: the things as small cards of their own
// (thing-row.tsx), in two folding groups (thing-group.tsx), Ready to hand
// off (what Bolt has a plan for, or is making one for) and To explore; a
// group with no card does not show. Hand off N, at the right end of the first
// title, sends only that group's ready things. Under them, Done: a row per
// thing, the last first, with where it went.

import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup, SortingView } from "@/api/schemas/signals";

import { readyOf } from "./hand-off-ready";
import { Icon, PillButton } from "./sieve-bits";
import { DoneList } from "./sieve-done";
import { ThingGroup } from "./thing-group";
import { splitGroups } from "./thing-groups";
import { ThingRow } from "./thing-row";
import { useHandOffAll } from "./use-hand-off-all";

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
  const shown = groups.filter(
    (group) => source === null || fromSource(group, byId, source),
  );
  const { handOff, explore } = splitGroups(shown);
  const ready = readyOf(handOff, sorting.planning);
  const handAll = useHandOffAll(
    ready.map((group) => group.id),
    onSaid,
  );
  const card = (group: SortGroup, leaving = false) => (
    <ThingRow
      key={group.id}
      group={group}
      signals={group.signals.flatMap((id) => byId.get(id) ?? [])}
      planning={sorting.planning.includes(group.id)}
      leaving={leaving}
      onSaid={onSaid}
    />
  );
  return (
    <>
      {groups.length === 0 && !waiting && (
        <p className="py-10 text-center text-muted-foreground">
          {t("signals.sieve.allDone")}
        </p>
      )}
      {handOff.length > 0 && (
        <ThingGroup
          title={t("signals.sieve.groupHandOff")}
          action={
            ready.length > 1 && (
              <PillButton tone="grey" busy={handAll.busy} onClick={handAll.go}>
                <Icon name="handoff" />
                {t("signals.sieve.handOffN", { count: ready.length })}
              </PillButton>
            )
          }
        >
          {handOff.map((group) =>
            card(group, handAll.busy && ready.includes(group)),
          )}
        </ThingGroup>
      )}
      {explore.length > 0 && (
        <ThingGroup title={t("signals.sieve.groupExplore")}>
          {explore.map((group) => card(group))}
        </ThingGroup>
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
