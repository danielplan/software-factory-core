// What the sorted signals and the stack of new signals are made of, worked
// out apart from the components so it is checked on its own: the topics the
// signals sit in, what kind of words a quote is (User words, Team note, Test
// finding, App event) and the sources on the stack.

import type { TFunction } from "i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";

// A topic: a name and the signals in it. A signal with no topic (one from
// before topics) is in the one with no name, "Not sorted yet", shown last.
export type Topic = { name: string | null; groups: SortGroup[] };

// The topics in the order Sieve gave the signals (a topic where its first
// signal is), the signals in each in their order; Not sorted yet last.
export function topicsOf(groups: readonly SortGroup[]): Topic[] {
  const named = new Map<string, SortGroup[]>();
  const unsorted: SortGroup[] = [];
  for (const group of groups) {
    if (group.topic === null) unsorted.push(group);
    else named.set(group.topic, [...(named.get(group.topic) ?? []), group]);
  }
  return [
    ...[...named].map(([name, inside]) => ({ name, groups: inside })),
    ...(unsorted.length > 0 ? [{ name: null, groups: unsorted }] : []),
  ];
}

// Whose words a quote is, by where it came from: User words (an interview,
// the feedback board), Team note (a note, the backlog), Test finding (a
// persona's test) or App event (the app's own errors and usage).
export const VOICES = [
  "userWords",
  "teamNote",
  "testFinding",
  "appEvent",
] as const;
export type Voice = (typeof VOICES)[number];

const VOICE_OF: Record<SignalRow["source"], Voice> = {
  interview: "userWords",
  feedback: "userWords",
  note: "teamNote",
  backlog: "teamNote",
  test: "testFinding",
  app: "appEvent",
  usage: "appEvent",
  errors: "appEvent",
};

export const voiceOf = (signal: Pick<SignalRow, "source">): Voice =>
  VOICE_OF[signal.source];

// The sources of some signals, each once, the one with most signals first.
export function sourcesOf(
  signals: readonly SignalRow[],
): SignalRow["source"][] {
  const counts = new Map<SignalRow["source"], number>();
  for (const one of signals)
    counts.set(one.source, (counts.get(one.source) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([source]) => source);
}

// Where a quote came from, in words: the persona's test and its step, the
// backlog issue, or the kind of source.
export function placeOf(signal: SignalRow, t: TFunction): string {
  if (signal.issue)
    return t("signals.sieve.fromBacklog", { number: signal.issue.number });
  if (signal.source === "test")
    return [
      signal.personaName
        ? t("signals.sieve.test", { name: signal.personaName })
        : t("words.sources.test"),
      signal.step
        ? t("signals.sieve.step", { number: signal.step.number })
        : "",
    ]
      .filter(Boolean)
      .join(", ");
  return t(`words.sources.${signal.source}`);
}

// When it was said or happened, as a short date.
export const whenOf = (signal: SignalRow, language: string): string =>
  new Date(signal.at).toLocaleDateString(language, {
    day: "numeric",
    month: "short",
  });

// The signals with a quote from the source picked on the chips; all of them
// when none is picked.
export function onlyFrom(
  groups: readonly SortGroup[],
  byId: ReadonlyMap<string, SignalRow>,
  source: SignalRow["source"] | null,
): SortGroup[] {
  return groups.filter(
    (group) =>
      source === null ||
      group.signals.some((id) => byId.get(id)?.source === source),
  );
}
