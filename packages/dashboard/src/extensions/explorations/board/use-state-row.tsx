// A prototype's State row and what it decides (state-row.ts): the entry
// marked, where the frame opens, and which entry is loading while its data is
// made. The row is drawn under the lane and again in the Bigger view, from
// the same picks.

import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage, VersionRun } from "@/api/client";

import type { ThingNode } from "./nodes";
import { StateRow } from "./prototype-state-row";
import { situationOf } from "./situation-view";
import {
  type Entry,
  dataNeededBy,
  isLoading,
  markedKey,
  openedAt,
  stateEntries,
} from "./state-row";

type Thing = Extract<ThingNode["data"]["thing"], { kind: "prototype" }>;

export type StateRowOf = {
  // Where the frame opens: a moment's address, and the state asked of it.
  at: { state: string; address?: string };
  // The row, for each place that shows it; none when there are no states.
  row: ReactNode;
  // The name of the data being made while the prototype starts again for a
  // switch, to say so in place of the start command's lines.
  dataMade: string | null;
  // A moment picked again opens it again: the frame loads its page once more.
  again: number;
};

export function useStateRow(
  page: ExplorationPage,
  thing: Thing,
  run: VersionRun | undefined,
  pick: (situation: string) => Promise<unknown>,
): StateRowOf {
  const t = useTranslation().t;
  const [picks, setPicks] = useState({ now: "", before: "" });
  // A switch asked and not answered yet.
  const [asking, setAsking] = useState(false);
  const [again, setAgain] = useState(0);
  // Older prototypes kept the maker's "States: none" as a state.
  const states = (thing.states ?? []).filter((name) => name !== "none");
  const current = situationOf(page.situations, run);
  const entries = stateEntries(page.situations, {
    moments: thing.moments ?? [],
    states,
    usual: t("explore.board.usualState"),
    ...(run?.knows ? { knows: run.knows } : {}),
  });
  const loading = isLoading(entries, picks.now, {
    asking,
    switching: run?.switching,
  });
  const marked = markedKey(entries, picks, current, loading);
  const onPick = (one: Entry) => {
    const needs = dataNeededBy(page.situations, states, one, {
      shown: marked,
      current,
      ...(run?.knows ? { knows: run.knows } : {}),
    });
    // The one already on: nothing is done (Start over is for starting again).
    if (one.kind === "data" && one.key === marked) return;
    if (one.kind === "moment" && one.key === marked)
      setAgain((count) => count + 1);
    setPicks({ now: one.key, before: marked });
    if (!needs) return;
    setAsking(true);
    void pick(needs).finally(() => {
      setAsking(false);
    });
  };
  const shown = markedKey(entries, picks, current, false);
  const row = (
    <StateRow
      entries={entries}
      shown={marked}
      loading={loading ? picks.now : null}
      onPick={onPick}
    />
  );
  const switching = run?.switching;
  const dataMade = switching
    ? (page.situations.names.find(({ key }) => key === switching)?.name ?? null)
    : null;
  return {
    at: openedAt(page.situations, states, entries, shown, current),
    row,
    dataMade,
    again,
  };
}
