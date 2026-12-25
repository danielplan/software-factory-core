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

import { type Cards } from "../../cards/cards.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import { Refused } from "../../refused.ts";
import { cardSource, cardWords } from "./card-words.ts";
import {
  dismissedIssues,
  handOffIssues,
  issuesOf,
  movedInto,
} from "./issue-acts.ts";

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
    cardWords(signal),
    "",
    `From ${[cardSource(signal), signal.persona, signal.at.slice(0, 10)].filter(Boolean).join(", ")}.`,
    "",
    ...(signal.repro ? [reproText(signal.repro), ""] : []),
    `<!-- factory:kobble signal=${signal.id} -->`,
  ];
}

// What a card says about these signals, one after the other.
const toldAll = (signals: KobbleSignal[]): string =>
  signals.map((signal) => told(signal).join("\n")).join("\n\n---\n\n");

// Fix: a GitHub issue on the connected board, in To do and labelled a bug,
// with what the signal says and where it came from; the signal goes to it. It
// carries no plan: Bolt plans it when it builds it.
export async function fixSignal(
  store: KobbleStore,
  id: string,
  cards: () => Cards,
): Promise<KobbleSignal> {
  const [signal] = await fixSignals(store, [id], cards);
  if (!signal) throw new Refused(`There is no signal “${id}”.`);
  return signal;
}

// Fix for a group Sieve put together: one card with all of them (each
// with its own mark), and every one goes to it.
export async function fixSignals(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  title: string | null = null,
  more = "",
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => fresh(store, id));
  const [first] = signals;
  if (!first) throw new Refused("There is no signal to fix.");
  const busy = ids.find((id) => fixing.has(id));
  if (busy)
    throw new Refused(`A card for signal ${busy} is being made already.`);
  for (const id of ids) fixing.add(id);
  try {
    const card = await cards().create(
      title ?? first.title ?? titleOf(cardWords(first)),
      [toldAll(signals), more].filter(Boolean).join("\n\n"),
      "todo",
    );
    if (signals.every((one) => one.type === "bug"))
      await cards().setType?.(card.number, "bug");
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
// mark) as a comment on that card, and every one goes to it; the issues
// among them are closed as moved into it.
export async function addToCard(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  card: number,
  more = "",
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => fresh(store, id));
  const connected = cards();
  await connected.comment(
    card,
    [`More of the same, from Signals:\n\n${toldAll(signals)}`, more]
      .filter(Boolean)
      .join("\n\n"),
  );
  const added = ids.map((id) =>
    store.put("signals", {
      ...fresh(store, id),
      status: "fixed",
      to: `#${String(card)}`,
    }),
  );
  await movedInto(connected, issuesOf(signals), card);
  return added;
}

// Hand off with issues in it: the oldest issue itself becomes the card, in
// To do; no new card is made.
export async function handOffToIssue(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  more = "",
): Promise<{ card: number; signals: KobbleSignal[] }> {
  const signals = ids.map((id) => fresh(store, id));
  const busy = ids.find((id) => fixing.has(id));
  if (busy)
    throw new Refused(`A card for signal ${busy} is being made already.`);
  for (const id of ids) fixing.add(id);
  try {
    const handed = await handOffIssues(store, signals, cards, toldAll);
    if (more) await cards().comment(handed.card, more);
    return handed;
  } finally {
    for (const id of ids) fixing.delete(id);
  }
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
      "Explorations is not installed: install it in the Marketplace (/extensions) to explore a signal.",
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
  group: {
    title: string;
    why: string;
    exploration: string | null;
    // Its ticket on the board, the exploration's issue from now on.
    ticket?: number | null;
  },
): { signals: KobbleSignal[]; exploration: Exploration } {
  const signals = ids.map((id) => fresh(store, id));
  if (!ideas)
    throw new Refused(
      "Explorations is not installed: install it in the Marketplace (/extensions) to explore a signal.",
    );
  const open = ideas
    .all()
    .find(
      (one) =>
        one.id === group.exploration &&
        ["waiting", "exploring"].includes(one.status),
    );
  const persona = signals.find((one) => one.persona)?.persona ?? undefined;
  const [issue] = issuesOf(signals);
  const target =
    open ??
    ideas.take({
      title: group.title,
      idea: group.why,
      ...(persona ? { persona } : {}),
      // From an issue (the oldest): handing the exploration off fills it in.
      ...((group.ticket ?? issue?.issue.number)
        ? { issue: group.ticket ?? issue?.issue.number }
        : {}),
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

// Dismiss a group: the issues in it are closed on the board first, with
// "Dismissed by Sieve: <why>" (the signals stay as they were when that
// fails, so it can be tried again).
export async function dismissSignals(
  store: KobbleStore,
  ids: string[],
  closing?: { cards: () => Cards; why: string },
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => fresh(store, id));
  await dismissedIssues(closing?.cards, issuesOf(signals), closing?.why ?? "");
  return ids.map((id) => dismissSignal(store, id));
}
