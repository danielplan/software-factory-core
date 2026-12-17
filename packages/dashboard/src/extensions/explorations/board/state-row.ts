// The one row of states on a prototype's frame. A state is a moment in using
// the feature: what the maker listed as `moments`, each an address in the
// running prototype (the first is how it opens). Beside them, the sets of
// made-up data the maker named for this feature (`states` that are
// situations), only when it did: a feature looks different with them (a
// list, a dashboard), not every page. A state from before moments, named
// only by `?state=`, stays a moment at that address.

import type { ExplorationPage } from "@/api/client";

import { stateOf } from "./situation-view.ts";

type Situations = ExplorationPage["situations"];

export type Entry =
  | {
      kind: "moment";
      key: string;
      name: string;
      address: string;
      // The data set it opens with (a situation's key), when it has one.
      data?: string;
    }
  | { kind: "state"; key: string; name: string; state: string }
  | { kind: "usual"; key: string; name: string }
  | {
      kind: "data";
      key: string;
      name: string;
      about: string;
      situation: string;
    };

export type Moment = { name: string; opens: string; data?: string };

// The data sets this prototype offers: the page's own start (the first),
// and the ones named in `states`; nothing when none is named, whatever the
// project's own demo or the world holds.
export function dataOffered(
  situations: Situations,
  states: readonly string[],
): Situations["names"] {
  const named = situations.names.filter(({ key }) => states.includes(key));
  const [first] = situations.names;
  if (named.length === 0 || !first) return [];
  return [first, ...named.filter((one) => one !== first)];
}

// The states named only by `?state=`: those that are not situations.
function otherStates(
  situations: Situations,
  states: readonly string[],
): string[] {
  const known = new Set(situations.names.map(({ key }) => key));
  return states.filter((state) => !known.has(state));
}

export function stateEntries(
  situations: Situations,
  on: {
    moments: readonly Moment[];
    states: readonly string[];
    usual: string;
  },
): Entry[] {
  const { moments, states } = on;
  const own = otherStates(situations, states);
  let asked: Entry[] = [];
  if (moments.length > 0)
    asked = moments.map(({ name, opens, data }, at) => ({
      kind: "moment",
      key: `moment:${String(at)}`,
      name,
      address: opens,
      ...(data ? { data } : {}),
    }));
  else if (own.length > 0)
    asked = [
      { kind: "usual", key: "usual", name: on.usual },
      ...own.map((state): Entry => ({
        kind: "state",
        key: `state:${state}`,
        name: state.replaceAll("-", " "),
        state,
      })),
    ];
  // A data set a moment already opens with is that moment: one entry, not two
  // that show the same page.
  const carried = new Set(moments.flatMap(({ data }) => (data ? [data] : [])));
  const data = dataOffered(situations, states)
    .filter(({ key }) => !carried.has(key))
    .map(({ key, name, about }): Entry => ({
      kind: "data",
      key: `data:${key}`,
      name,
      about,
      situation: key,
    }));
  if (asked.length > 0) return [...asked, ...data];
  // One data set alone is no choice: it is how the data already is.
  return data.length > 1 ? data : [];
}

// The entry highlighted: the one picked, else how the prototype opens (the
// first moment), else the situation it is in.
export function shownKey(
  entries: readonly Entry[],
  picked: string,
  current: string | null,
): string {
  if (entries.some(({ key }) => key === picked)) return picked;
  const [first] = entries;
  if (first && first.kind !== "data") return first.key;
  const now = entries.find(({ key }) => key === `data:${current ?? ""}`);
  return (now ?? first)?.key ?? "";
}

// Where the frame opens the prototype for the entry shown: a moment's own
// address says it all (no state is added to it); a set of data opens on the
// first moment's page, where the feature is (a list on /orders, not the home
// page), with the situation asked of it; else the page's own start with the
// state asked of it (`?state=`).
export function openedAt(
  situations: Situations,
  states: readonly string[],
  entries: readonly Entry[],
  shown: string,
  current: string | null,
): { state: string; address?: string } {
  const entry = entries.find(({ key }) => key === shown);
  if (entry?.kind === "moment") return { state: "", address: entry.address };
  const picked = entry?.kind === "state" ? entry.state : "";
  const state = stateOf(situations, states, picked, current);
  const first = entries.find(({ kind }) => kind === "moment");
  return entry?.kind === "data" && first?.kind === "moment"
    ? { state, address: first.address }
    : { state };
}

// The data set a moment brings back when picked: the one it opens with, when
// the row offers it (the feature has data sets, the product knows it) and the
// prototype shows another. A moment opens the same way twice, whatever was
// picked between.
export function dataBroughtBy(
  situations: Situations,
  states: readonly string[],
  entry: Entry,
  current: string | null,
): string | null {
  if (entry.kind !== "moment" || !entry.data || entry.data === current)
    return null;
  const { data } = entry;
  return dataOffered(situations, states).some(({ key }) => key === data)
    ? data
    : null;
}
