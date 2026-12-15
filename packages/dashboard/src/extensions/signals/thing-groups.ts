// What the sorted things and the stack of new signals are made of, worked
// out apart from the components so it is checked on its own: the two groups
// (Ready to hand off, To explore), how many are ready to send, who said a
// thing, the second line of its card and the sources on the stack.

import type { TFunction } from "i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";

import { readyOf } from "./hand-off-ready.ts";

// The things to hand off (Bolt has a plan for them, or is making one) and the
// things to explore, each in the order Sieve gave.
export function splitGroups(groups: readonly SortGroup[]): {
  handOff: SortGroup[];
  explore: SortGroup[];
} {
  return {
    handOff: groups.filter((group) => group.kind === "handoff"),
    explore: groups.filter((group) => group.kind !== "handoff"),
  };
}

// How many of the things can be handed off now (what Hand off N sends).
export function handOffCount(
  groups: readonly SortGroup[],
  planning: readonly string[],
): number {
  return readyOf(groups, planning).length;
}

export type Person = {
  // The persona's name; none for someone no persona stands for.
  name: string | null;
  face: SignalRow["personaFace"];
  source: SignalRow["source"];
};

// The people who said a thing: a persona counts once however often they said
// it; a signal from no persona is one person.
export function peopleOf(signals: readonly SignalRow[]): Person[] {
  const seen = new Set<string>();
  const people: Person[] = [];
  for (const one of signals) {
    const key = one.personaName
      ? `name:${one.personaName}`
      : `signal:${one.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    people.push({
      name: one.personaName,
      face: one.personaFace,
      source: one.source,
    });
  }
  return people;
}

// Whose test it was, or where the signals came from.
function fromOf(first: SignalRow | undefined, t: TFunction): string {
  if (first?.personaName)
    return t("signals.sieve.test", { name: first.personaName });
  return first ? t(`words.sources.${first.source}`) : "";
}

// A card's second line: where the signal came from, and how many people said
// it when more than one.
export function fromWords(signals: readonly SignalRow[], t: TFunction): string {
  const people = peopleOf(signals).length;
  return [
    fromOf(signals[0], t),
    people > 1 ? t("signals.sieve.peopleSaid", { count: people }) : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

// The sources of some signals, each once, the one with most signals first.
export function sourcesOf(
  signals: readonly SignalRow[],
): SignalRow["source"][] {
  const counts = new Map<SignalRow["source"], number>();
  for (const one of signals)
    counts.set(one.source, (counts.get(one.source) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([source]) => source);
}
