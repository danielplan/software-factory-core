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
import { type Held, type ReadyCheck, toBuild } from "../../cards/readiness.ts";
import { writtenAt } from "../../cards/overtaken.ts";
import { shownNow } from "../../cards/shown-now.ts";
import type { IdeasPlug, Sketched } from "../../plugs/ideas.ts";
import { Refused } from "../../refused.ts";
import { cardSource, cardWords } from "./card-words.ts";
import {
  dismissedIssues,
  handOffIssues,
  issuesOf,
  movedInto,
} from "./issue-acts.ts";

// A new signal, not handled yet.
export function freshSignal(store: KobbleStore, id: string): KobbleSignal {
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
// carries no plan: Bolt plans it when it builds it. A signal that is a Backlog
// issue already moves that issue instead.
export async function fixSignal(
  store: KobbleStore,
  id: string,
  cards: () => Cards,
  ready?: ReadyCheck,
): Promise<KobbleSignal> {
  const [signal] = await fixSignals(store, [id], cards, ready && { ready });
  if (!signal) throw new Refused(`There is no signal “${id}”.`);
  return signal;
}

// What a card gets beside the signals: a title (else the first signal's),
// more text, and the check for what is Kobble's to fix (cards/readiness.ts):
// such a card waits in the backlog, not in To do.
type Fixing = {
  title?: string | null;
  more?: string;
  ready?: ReadyCheck;
};

// The card is there already: a type that cannot be set undoes nothing, or
// trying again would make a second card.
async function labelBug(cards: Cards, number: number): Promise<void> {
  await cards.setType?.(number, "bug").catch(() => undefined);
}

// The card, made in To do and, all bugs, labelled one; one that may not go
// there is made in the backlog and held with why. Answers its number.
async function madeCard(
  cards: () => Cards,
  {
    title,
    text,
    bug,
    since,
  }: { title: string; text: string; bug: boolean; since: string },
  ready: ReadyCheck | undefined,
): Promise<number> {
  const held = ready ? await ready(`${title}\n\n${text}`, { since }) : null;
  const card = await cards().create(title, text, held ? "backlog" : "todo");
  if (bug) await labelBug(cards(), card.number);
  if (held) await toBuild(cards(), card.number, held);
  return card.number;
}

// Fix for a group Sieve put together: one card with all of them (each
// with its own mark), and every one goes to it. With issues among them no
// card is made: the oldest issue is the card (handOffToIssue).
export async function fixSignals(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  { title = null, more = "", ready }: Fixing = {},
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => freshSignal(store, id));
  const [first] = signals;
  if (!first) throw new Refused("There is no signal to fix.");
  const busy = ids.find((id) => fixing.has(id));
  if (busy)
    throw new Refused(`A card for signal ${busy} is being made already.`);
  const bug = signals.every((one) => one.type === "bug");
  const [issue] = issuesOf(signals);
  if (issue) {
    // Before the move, so the label is there when the builder takes it.
    if (bug) await labelBug(cards(), issue.issue.number);
    const handed = await handOffToIssue(store, ids, cards, more, ready);
    return handed.signals;
  }
  for (const id of ids) fixing.add(id);
  try {
    const number = await madeCard(
      cards,
      {
        title: title ?? first.title ?? titleOf(cardWords(first)),
        text: [toldAll(signals), more].filter(Boolean).join("\n\n"),
        bug,
        since: firstSaid(signals),
      },
      ready,
    );
    return ids.map((id) =>
      store.put("signals", {
        ...freshSignal(store, id),
        status: "fixed",
        to: `#${String(number)}`,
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
  { more = "", ready }: Omit<Fixing, "title"> = {},
): Promise<KobbleSignal[]> {
  const signals = ids.map((id) => freshSignal(store, id));
  const connected = cards();
  const held = ready && (await overtakenAdded(connected, card, signals, ready));
  await connected.comment(
    card,
    [`More of the same, from Signals:\n\n${toldAll(signals)}`, more]
      .filter(Boolean)
      .join("\n\n"),
  );
  const added = ids.map((id) =>
    store.put("signals", {
      ...freshSignal(store, id),
      status: "fixed",
      to: `#${String(card)}`,
    }),
  );
  await movedInto(connected, issuesOf(signals), card);
  if (held) await toBuild(connected, card, held);
  return added;
}

// When the first of the signals was said: their words are that old.
const firstSaid = (signals: KobbleSignal[]): string =>
  signals.map((one) => one.at).sort((a, b) => a.localeCompare(b))[0] ?? "";

// Only a newer decision holds a card that is there already.
const onlyNewer = (held: Held | null) =>
  held && "question" in held ? held : null;

// Whether a newer decision overtook what is added to a card that waits in To
// do; a card anywhere else is not being sent there.
async function overtakenAdded(
  cards: Cards,
  card: number,
  signals: KobbleSignal[],
  ready: ReadyCheck,
) {
  const now = await shownNow(cards, card)
    // The board's failure shows where the card is commented on next.
    .catch(() => null);
  if (now?.stage !== "todo") return null;
  const since = await writtenAt(cards, card, firstSaid(signals));
  return onlyNewer(
    await ready(toldAll(signals), { since, onlyOvertaken: true }),
  );
}

// Hand off with issues in it: the oldest issue itself becomes the card, in
// To do; no new card is made.
export async function handOffToIssue(
  store: KobbleStore,
  ids: string[],
  cards: () => Cards,
  more = "",
  ready?: ReadyCheck,
): Promise<{ card: number; signals: KobbleSignal[] }> {
  const signals = ids.map((id) => freshSignal(store, id));
  const busy = ids.find((id) => fixing.has(id));
  if (busy)
    throw new Refused(`A card for signal ${busy} is being made already.`);
  for (const id of ids) fixing.add(id);
  try {
    const text = [toldAll(signals), more].filter(Boolean).join("\n\n");
    const held = ready ? await issueHeld(cards, signals, text, ready) : null;
    const handed = await handOffIssues(store, signals, cards, toldAll, held);
    if (more) await cards().comment(handed.card, more);
    return handed;
  } finally {
    for (const id of ids) fixing.delete(id);
  }
}

// The check of the oldest issue among the signals, which becomes the card.
async function issueHeld(
  cards: () => Cards,
  signals: KobbleSignal[],
  text: string,
  ready: ReadyCheck,
): Promise<Held | null> {
  const [first] = issuesOf(signals);
  const since = first && (await writtenAt(cards(), first.issue.number));
  return await ready(text, { since });
}

export function dismissSignal(store: KobbleStore, id: string): KobbleSignal {
  return store.put("signals", {
    ...freshSignal(store, id),
    status: "dismissed",
  });
}

// Explore: handed to Explorations as an idea it heard (its plug): added to
// the open exploration the check found for it, or a new exploration that
// waits to be started. Refused while Explorations is not installed.
export function exploreSignal(
  store: KobbleStore,
  id: string,
  ideas: IdeasPlug | null,
): { signal: KobbleSignal; exploration: Exploration } {
  const signal = freshSignal(store, id);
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
  ideas: IdeasPlug | null,
  group: {
    signals: string[];
    title: string;
    why: string;
    exploration: string | null;
    // Its ticket on the board, the exploration's issue from now on.
    ticket?: number | null;
    // The open card Sieve found about the same.
    card?: number | null;
    // What Doodle drew for it already.
    sketches?: Sketched[];
  },
): { signals: KobbleSignal[]; exploration: Exploration } {
  const signals = group.signals.map((id) => freshSignal(store, id));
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
  const own = group.ticket ?? issue?.issue.number;
  const target =
    open ??
    ideas.take({
      title: group.title,
      idea: group.why,
      ...(persona ? { persona } : {}),
      // From an issue (the oldest): handing the exploration off fills it in.
      ...(own ? { issue: own } : {}),
      ...(group.card && group.card !== own ? { foundCard: group.card } : {}),
      sketches: group.sketches ?? [],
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
  const signals = ids.map((id) => freshSignal(store, id));
  await dismissedIssues(closing?.cards, issuesOf(signals), closing?.why ?? "");
  return ids.map((id) => dismissSignal(store, id));
}
