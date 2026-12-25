// The tickets: Next first, the team's own plan, then the groups, each with
// its icon, its name and its count (ticket-group.tsx), and under them what
// was handed off and finished (finished.tsx).

import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup, SortingView } from "@/api/schemas/signals";

import { Finished } from "./finished";
import { GroupIcon, NextIcon } from "./group-icon";
import { aroundOf } from "./row-around";
import { LeavingRow, useLeaving } from "./thing-leaving";
import { ThingRow } from "./thing-row";
import { onlyFrom, topicsOf } from "./thing-groups";
import { TicketGroup } from "./ticket-group";
import { arrangeWith } from "./use-arrange";
import { type HandingAll, NextAll } from "./hand-off-all";
import { wayOf } from "./way-out";

type Props = Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  handAll: HandingAll;
  // Only the tickets with a signal from this source, when one is picked.
  source: SignalRow["source"] | null;
  // The ticket asked for from the ready row, and that it is in view now.
  asked: string | null;
  onShown: () => void;
  onSaid: (said: string) => void;
}>;

// The tickets planned next, in the team's order, and the rest.
function split(groups: SortGroup[], next: readonly string[]) {
  const byId = new Map(groups.map((one) => [one.id, one]));
  const planned = next.flatMap((id) => byId.get(id) ?? []);
  const taken = new Set(planned.map((one) => one.id));
  return { planned, rest: groups.filter((one) => !taken.has(one.id)) };
}

// The planned ones "Hand off N clear ones" takes.
const clearOf = (
  planned: SortGroup[],
  doing: (id: string) => unknown,
): SortGroup[] =>
  planned.filter((one) => wayOf(one) === "clear" && doing(one.id) === null);

export function Things(props: Props) {
  const { sorting, byId, handAll, source, asked, onShown, onSaid } = props;
  const t = useTranslation().t;
  const { shown: all, gone } = useLeaving(sorting.groups, sorting.done);
  const { planned, rest } = split(onlyFrom(all, byId, source), sorting.next);
  const arrange = arrangeWith(onSaid);
  const topics = [...new Set(sorting.groups.flatMap((one) => one.topic ?? []))];
  const doing = (id: string) =>
    sorting.working.find((one) => one.id === id)?.did ??
    (handAll.going.includes(id) ? ("handoff" as const) : null);
  const row = (group: SortGroup, list: SortGroup[], next: boolean) =>
    gone.has(group.id) ? (
      <LeavingRow key={group.id} group={group} />
    ) : (
      <ThingRow
        key={group.id}
        group={group}
        signals={group.signals.flatMap((id) => byId.get(id) ?? [])}
        working={doing(group.id)}
        around={aroundOf({ group, list, next, topics, arrange })}
        asked={asked === group.id}
        onShown={onShown}
        onSaid={onSaid}
      />
    );
  const clear = clearOf(planned, doing);
  const nothing = sorting.groups.length === 0;
  return (
    <>
      {!nothing && (
        <TicketGroup
          next
          asked={planned.some((one) => one.id === asked)}
          icon={<NextIcon />}
          title={t("signals.sieve.next")}
          count={planned.length}
          action={<NextAll clear={clear} all={handAll} />}
          onDrop={(ticket) => {
            void arrange.place({ group: ticket, next: true, before: null });
          }}
        >
          {planned.map((group) => row(group, planned, true))}
          {planned.length === 0 && (
            <p className="m-0 p-4 text-[13.5px] text-muted-foreground">
              {t("signals.sieve.nextEmpty")}
            </p>
          )}
        </TicketGroup>
      )}
      {topicsOf(rest).map((topic) => {
        const name = topic.name ?? t("signals.sieve.notSorted");
        return (
          <TicketGroup
            key={topic.name ?? ""}
            icon={
              <GroupIcon
                topic={name}
                chosen={sorting.icons[topic.name ?? ""]}
              />
            }
            title={name}
            count={topic.groups.length}
            asked={topic.groups.some((one) => one.id === asked)}
            onDrop={(ticket) => {
              void arrange.place({
                group: ticket,
                next: false,
                topic: topic.name,
                before: null,
              });
            }}
          >
            {topic.groups.map((group) => row(group, topic.groups, false))}
          </TicketGroup>
        );
      })}
      <Finished sorting={sorting} arrange={arrange} />
    </>
  );
}
