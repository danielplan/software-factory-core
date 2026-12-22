// PROTOTYPE ONLY, never for the product: made-up signals kept in the page, so
// "start with these 3" can be tried. ?state= picks the moment or data set.

import { useSyncExternalStore } from "react";

import type { SignalsView } from "@/api/schemas/signals";

type Source = "backlog" | "feedback" | "app" | "interview" | "test";
// title, why it matters, topic, type, reports
type Made = [string, string, string, "bug" | "wish", number];

// Read before, most important first.
const READ: Made[] = [
  ["Builds get a second session that stops or clashes", "wastes builder time and risks overwriting work", "Builder", "bug", 4],
  ["Runs stop on problems Kobble does not check for", "cards stay stuck until someone notices", "Builder", "bug", 3],
  ["Cards wait for you over the feature check's proof", "needs your decision", "Feature check", "wish", 6],
  ["Agents cannot open pages saved on disk", "screens stay unproven", "Feature check", "bug", 3],
  ["The implement step stops when the run file is missing", "a resumed card builds nothing", "Builder", "bug", 2],
  ["Cards stall over proof you already waived", "you have to step in", "Feature check", "bug", 2],
  ["Copies cannot start when a port is taken", "the feature check never runs", "Feature check", "wish", 2],
  ["AI features cannot be proven without a key", "costs extra rounds", "Feature check", "wish", 2],
  ["Cards built side by side clash over numbers", "extra merge work", "Builder", "wish", 2],
  ["Cards get stuck on promises a phone would prove", "needs your decision", "Feature check", "wish", 2],
  ["Building with Codex stops on a setting", "seen once", "Builder", "bug", 2],
  ["The hand-off animation is too slow", "small, but felt every day", "Signals", "wish", 2],
  ["Owners want a model for each agent", "asked once, big change", "Settings", "wish", 1],
  ["A new exploration should start as a chat", "asked once", "Explorations", "wish", 5],
];

// Not read yet: they come in when Sieve has finished.
const NEW: Made[] = [
  ["The sync step fails and no card gets built", "stops the whole build line", "Builder", "bug", 7],
  ["Pressing Merge shows nothing while it merges", "people press twice", "Factory", "bug", 4],
  ["Screens come out without feedback", "clearer UI docs would prevent it", "Docs", "wish", 4],
  ["A paused card still says it is building", "misleading", "Factory", "bug", 4],
  ["Settings says Codex is not signed in when it is", "confusing", "Settings", "bug", 3],
  ["Home shows long walls of text", "hard to scan", "Home", "bug", 3],
  ["Release notes miss small fixes", "seen twice", "Releases", "wish", 2],
  ["Checks run twice before a commit", "20 minutes lost in a run", "Builder", "wish", 2],
  ["Setup misses the iPhone build tools", "seen once", "Setup", "wish", 2],
  ["Doodle no longer checks the team's goal", "needs your decision", "Explorations", "wish", 1],
];

const SOURCES: Source[] = ["backlog", "backlog", "feedback", "app", "test", "interview"];

type Data = SignalsView;

function build(made: Made[], from: number) {
  let n = from;
  const signals: unknown[] = [];
  const groups = made.map(([title, why, topic, type, reports], at) => {
    const ids = Array.from({ length: reports }, (_, i) => {
      n += 1;
      const id = `S-${String(n).padStart(4, "0")}`;
      signals.push({
        id,
        type: type === "bug" ? "bug" : "idea",
        source: SOURCES[n % SOURCES.length],
        sourceId: null,
        customer: null,
        persona: null,
        personaName: null,
        personaFace: null,
        at: new Date(Date.now() - n * 3_600_000).toISOString(),
        text: `${i === 0 ? title : `Again (${String(i + 1)}): ${title}`}\n\nMade-up report ${String(n)}.`,
        status: "new",
        to: null,
        already: null,
      });
      return id;
    });
    return {
      id: `G-${String(from + at + 1)}`,
      title,
      why,
      signals: ids,
      kind: type === "bug" ? "handoff" : "explore",
      topic,
      about: why,
      detail: `${title}: ${why}.`,
      type,
      area: topic,
      proposals: [],
      again: null,
      card: null,
      exploration: null,
      plan: null,
      moved: false,
      fresh: [],
      tryOut: null,
    };
  });
  return { signals, groups };
}

function view(signals: unknown[], groups: unknown[], unsorted: string[], reading: boolean, read: boolean): Data {
  return {
    interviews: [],
    signals,
    counts: { new: signals.length },
    sync: { connected: true, address: "https://acme.example", last: new Date().toISOString(), next: null, problem: null },
    tests: [],
    sorting: {
      sorting: reading,
      at: read ? new Date().toISOString() : null,
      groups,
      planning: [],
      done: [],
      unsorted,
      problem: null,
    },
  } as unknown as Data;
}

const idsOf = (signals: unknown[]) => (signals as { id: string }[]).map((one) => one.id);

// The order after reading everything: new ones move up where they matter more.
function ranked<T>(old: T[], fresh: T[]): T[] {
  return [fresh[0]!, old[0]!, old[1]!, old[2]!, fresh[1]!, ...old.slice(3), ...fresh.slice(2)];
}

const query = new URLSearchParams(window.location.search);
export const prototypeState = query.get("state") ?? "open";

function start(): Data {
  const old = build(READ, 0);
  const fresh = build(NEW, 100);
  const all = [...old.signals, ...fresh.signals];
  const reading = view(all, old.groups, idsOf(fresh.signals), true, true);
  const done = view(all, ranked(old.groups, fresh.groups), [], false, true);
  if (prototypeState === "empty") return view([], [], [], false, false);
  if (prototypeState === "first") return view(all, [], idsOf(all), true, false);
  if (prototypeState === "everyday") {
    const few = build(READ.slice(0, 5), 0);
    return view(few.signals, few.groups, [], false, true);
  }
  if (prototypeState === "open") {
    setTimeout(() => {
      // What was dealt with while Sieve read stays gone.
      const gone = new Set(old.groups.map((one) => one.id));
      for (const one of data.sorting.groups) gone.delete(one.id);
      const groups = done.sorting.groups.filter((one) => !gone.has(one.id));
      const left = new Set(groups.flatMap((one) => one.signals));
      set({
        ...done,
        signals: done.signals.filter((one) => left.has(one.id)),
        counts: { new: left.size },
        sorting: { ...done.sorting, groups, done: data.sorting.done },
      });
    }, 25_000);
    return reading;
  }
  if (prototypeState === "not-sorted") return reading;
  return done;
}

const listeners = new Set<() => void>();
let data: Data;
function set(next: Data) {
  data = next;
  for (const tell of listeners) tell();
}
data = start();

export const usePrototypeSignals = () =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => data,
  );

let card = 830;

// Hand off, Explore and Dismiss, on the made-up data only.
export function prototypeAct(id: string, route: string): void {
  const group = data.sorting.groups.find((one) => one.id === id);
  if (!group || !["handoff", "explore", "dismiss"].includes(route)) return;
  card += 1;
  const done = {
    handoff: { did: "card" as const, id: `#${String(card)}`, column: "To do" },
    explore: { did: "exploration" as const, id: "X-44", column: null },
    dismiss: { did: "dismissed" as const, id: null, column: null },
  }[route as "handoff"];
  const signals = data.signals.filter((one) => !group.signals.includes(one.id));
  set({
    ...data,
    signals,
    counts: { new: signals.length },
    sorting: {
      ...data.sorting,
      groups: data.sorting.groups.filter((one) => one.id !== id),
      done: [...data.sorting.done, { ...done, title: group.title }],
    },
  });
}
