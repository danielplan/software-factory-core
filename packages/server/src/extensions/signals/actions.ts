// What a person does with a signal on the Signals page: Fix (a card on the
// connected board), Explore or Add to an exploration (Explorations' plug),
// Dismiss. Each answers with what it changed, or is refused with why.

import {
  type Exploration,
  type KobbleSignal,
  type KobbleStore,
  reproText,
  titleOf,
} from "@software-factory/core";

import { type Cards, withPlan } from "../../cards/cards.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import { Refused } from "../../refused.ts";

// A new signal, not handled yet.
export function fresh(store: KobbleStore, id: string): KobbleSignal {
  const signal = store.get("signals", id);
  if (!signal) throw new Refused(`There is no signal “${id}”.`);
  if (signal.status !== "new")
    throw new Refused(`Signal ${id} is handled already (${signal.status}).`);
  return signal;
}

// The signals a card is being made for now: a second Fix while GitHub is
// still making the first card is refused, so no card is made twice.
const fixing = new Set<string>();

// What a card says about one signal: its words, where it came from, how to
// reproduce it, and its hidden mark.
function told(signal: KobbleSignal): string[] {
  return [
    signal.text,
    "",
    `From ${[signal.source === "app" ? "the app" : signal.source, signal.persona, signal.at.slice(0, 10)].filter(Boolean).join(", ")}.`,
    "",
    ...(signal.repro ? [reproText(signal.repro), ""] : []),
    `<!-- factory:kobble signal=${signal.id} -->`,
  ];
}

// Fix: a GitHub issue on the connected board, in To do, with what the
// signal says and where it came from, and the plan the team agreed to (the
// card's agreed plan, so the builder does not plan again); the signal goes
// to it.
export async function fixSignal(
  store: KobbleStore,
  id: string,
  cards: () => Cards,
  plan: { title: string; text: string } | null = null,
): Promise<KobbleSignal> {
  const [signal] = await fixSignals(store, [id], cards, plan);
  if (!signal) throw new Refused(`There is no signal “${id}”.`);
  return signal;
}

// Fix for a group Sieve put together: one card with all of them (each
// with its own mark), and every one goes to it.
export async function fixSignals(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  plan: { title: string; text: string } | null = null,
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => fresh(store, id));
  const [first] = signals;
  if (!first) throw new Refused("There is no signal to fix.");
  const busy = ids.find((id) => fixing.has(id));
  if (busy)
    throw new Refused(`A card for signal ${busy} is being made already.`);
  for (const id of ids) fixing.add(id);
  try {
    const body = signals
      .map((signal) => told(signal).join("\n"))
      .join("\n\n---\n\n");
    const card = await cards().create(
      plan?.title ?? titleOf(first.text),
      plan ? withPlan(body, plan.text) : body,
      "todo",
    );
    return ids.map((id) =>
      store.put("signals", {
        ...fresh(store, id),
        status: "fixed",
        to: `#${String(card.number)}`,
      }),
    );
  } finally {
    for (const id of ids) fixing.delete(id);
  }
}

// Hand off to an open card it is the same as: the signals (each with its
// mark) as a comment on that card, and every one goes to it.
export async function addToCard(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  card: number,
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => fresh(store, id));
  const body = signals
    .map((signal) => told(signal).join("\n"))
    .join("\n\n---\n\n");
  await cards().comment(card, `More of the same, from Signals:\n\n${body}`);
  return ids.map((id) =>
    store.put("signals", {
      ...fresh(store, id),
      status: "fixed",
      to: `#${String(card)}`,
    }),
  );
}

export function dismissSignal(store: KobbleStore, id: string): KobbleSignal {
  return store.put("signals", { ...fresh(store, id), status: "dismissed" });
}

// Explore: handed to Explorations as an idea it heard (its plug): added to
// the open exploration the check found for it, or a new exploration that
// waits to be started. Refused while Explorations is not installed.
export function exploreSignal(
  store: KobbleStore,
  id: string,
  ideas: IdeasPlug | null,
): { signal: KobbleSignal; exploration: Exploration } {
  const signal = fresh(store, id);
  if (!ideas)
    throw new Refused(
      "Explorations is not installed: install it in the Marketplace (#extensions) to explore a signal.",
    );
  const exploration = ideas.hear(signal);
  const explored = store.put("signals", {
    ...signal,
    status: "explored",
    to: exploration.id,
  });
  return { signal: explored, exploration };
}

// Explore for a group Sieve put together: all of them into one
// exploration, the open one Sieve found for them, else a new one named
// after the group that waits to be started.
export function exploreSignals(
  store: KobbleStore,
  ids: string[],
  ideas: IdeasPlug | null,
  group: { title: string; why: string; exploration: string | null },
): { signals: KobbleSignal[]; exploration: Exploration } {
  const signals = ids.map((id) => fresh(store, id));
  if (!ideas)
    throw new Refused(
      "Explorations is not installed: install it in the Marketplace (#extensions) to explore a signal.",
    );
  const open = ideas
    .all()
    .find(
      (one) =>
        one.id === group.exploration &&
        ["waiting", "exploring"].includes(one.status),
    );
  const persona = signals.find((one) => one.persona)?.persona ?? undefined;
  const target =
    open ??
    ideas.take({
      title: group.title,
      idea: group.why,
      ...(persona ? { persona } : {}),
    });
  let exploration = target;
  const explored = signals.map((signal) => {
    exploration = ideas.hear({
      ...signal,
      already: { kind: "exploration", id: target.id, title: target.title },
    });
    return store.put("signals", {
      ...signal,
      status: "explored",
      to: target.id,
    });
  });
  return { signals: explored, exploration };
}

export function dismissSignals(
  store: KobbleStore,
  ids: string[],
): KobbleSignal[] {
  ids.forEach((id) => fresh(store, id));
  return ids.map((id) => dismissSignal(store, id));
}
