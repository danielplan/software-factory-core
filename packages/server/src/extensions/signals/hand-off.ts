// Hand off one of Sieve's things (a bug): the signals added to the open card
// it is the same as (the issues among them moved into it), or the oldest issue
// in it moved to To do (no new card), or a new card in To do; with what Sieve
// saw when it tried the bug out. The card gets no plan: Bolt plans it when it
// builds it, unless Doodle planned it (plan-card.ts): then the plan goes as it
// is, said to be nobody's when it goes by itself. It is labelled a bug. A thing with a ticket on the board is
// that issue itself: it moves to To do as it is. One that only Kobble can fix does
// not go to To do: its card waits in the backlog (cards/readiness.ts).

import type { KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { AUTO_FIX_LABEL, RECURRING_LABEL } from "../../cards/fix-labels.ts";
import { writtenAt } from "../../cards/overtaken.ts";
import { type ReadyCheck, toBuild } from "../../cards/readiness.ts";
import { Refused } from "../../refused.ts";
import { addToCard, fixSignals, handOffToIssue } from "./actions.ts";
import { closeTicket, issuesOf, movedInto } from "./issue-acts.ts";
import { planForCard } from "./plan-card.ts";
import { writeEdit } from "./issue-words.ts";
import { recurringLine } from "./recurring.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import { tryOutCardText } from "./try-out-card.ts";

// What was done: how it is told in Done, and where it went.
export type HandedOff = {
  did: "card" | "added" | "moved";
  to: string | null;
  // It waits in the backlog: only Kobble can fix it (cards/readiness.ts).
  held?: true;
};

// A bug nobody has seen happen: Bolt looks for itself before fixing. One
// that went by itself is not fixed on a guess.
const untriedLine = ({ type, tryOut }: SortGroup, alone: boolean): string => {
  if (type !== "bug" || tryOut?.state === "seen") return "";
  if (alone)
    return "Nobody has seen this one happen yet. Make it happen in the running product before you fix it. If you can't, stop and say so: don't guess a fix.";
  return tryOut?.state === "not-seen"
    ? "Sieve tried this one out and did not see it happen. Look for it in the running product yourself before you fix it."
    : "Nobody has seen this one happen yet. Look for it in the running product yourself before you fix it.";
};

// What handing off works on. `alone`: it goes by itself.
type On = {
  store: KobbleStore;
  project: string;
  cards: () => Cards;
  alone?: boolean;
  // Holds what only Kobble can fix; none: everything goes to To do.
  ready?: ReadyCheck;
};

// A ticket says only the problem: what it breaks goes with it, so Bolt can
// work out what should happen.
const agreedLine = ({ agreed }: SortGroup): string =>
  agreed ? `What it breaks was agreed in: ${agreed}` : "";

async function sendGroup(group: SortGroup, on: On): Promise<HandedOff> {
  const { store, cards } = on;
  const plan = planForCard(group, on.alone === true);
  const more = [
    untriedLine(group, on.alone === true),
    agreedLine(group),
    recurringLine(group),
    tryOutCardText(group, { store, project: on.project }),
    plan,
  ]
    .filter(Boolean)
    .join("\n\n");
  const issues = issuesOf(
    group.signals.flatMap((one) => store.get("signals", one) ?? []),
  );
  const ticket = group.ticket?.number ?? null;
  if (ticket !== null && group.card === null)
    return await handOffTicket(group, ticket, on, more);
  if (group.card !== null)
    return await addedToCard(group, group.card, on, more);
  if (issues.length > 0) {
    const { card } = await handOffToIssue(
      store,
      group.signals,
      cards,
      more,
      titled(group.title, on.ready),
    );
    await cards().setType?.(card, "bug");
    return { did: "card", to: `#${String(card)}` };
  }
  const [first] = await fixSignals(store, group.signals, cards, {
    title: group.title,
    more,
    ...(on.ready ? { ready: on.ready } : {}),
  });
  return { did: "card", to: first?.to ?? null };
}

// The check, told the thing's title too.
const titled = (
  title: string,
  ready: ReadyCheck | undefined,
): ReadyCheck | undefined =>
  ready && ((text, asked) => ready(`${title}\n\n${text}`, asked));

// The check, remembering whether it held anything as Kobble's. `pass` is
// what hands it on. A card a newer decision overtook is not said here: its
// question is on the Factory page.
export function watching(check: ReadyCheck | undefined) {
  const seen = { held: false };
  const ready: ReadyCheck | undefined =
    check &&
    (async (text, asked) => {
      const why = await check(text, asked);
      seen.held ||= why !== null && "kobble" in why;
      return why;
    });
  return { pass: ready ? { ready } : {}, held: () => seen.held };
}

// Sends one, saying when it was held.
async function handOffGroup(group: SortGroup, on: On): Promise<HandedOff> {
  const watched = watching(on.ready);
  const handed = await sendMarked(group, { ...on, ...watched.pass });
  return watched.held() ? { ...handed, held: true } : handed;
}

// Sends one, and marks the card of a bug that came back or went by itself.
async function sendMarked(group: SortGroup, on: On): Promise<HandedOff> {
  if (group.ticket?.number === null && group.card === null)
    throw new Refused(
      "It is not on the board yet. Try again once the board answers.",
    );
  const handed = await sendGroup(group, on);
  const number = Number(handed.to?.slice(1));
  // The card is there already: a label that cannot be set undoes nothing.
  const labels = [
    ...(on.alone ? [AUTO_FIX_LABEL] : []),
    ...(group.recurs?.length ? [RECURRING_LABEL] : []),
  ];
  if (labels.length > 0 && number)
    await on
      .cards()
      .addLabels?.(number, labels)
      .catch(() => undefined);
  return handed;
}

// The signals added to the open card the thing is the same as; its own
// ticket moved into that card.
async function addedToCard(
  group: SortGroup,
  card: number,
  on: Pick<On, "store" | "cards" | "ready">,
  more: string,
): Promise<HandedOff> {
  const { store, cards } = on;
  const issues = issuesOf(
    group.signals.flatMap((one) => store.get("signals", one) ?? []),
  );
  await addToCard(store, group.signals, cards, card, {
    more,
    ...(on.ready ? { ready: on.ready } : {}),
  });
  const { number, borrowed } = group.ticket ?? {};
  if (number && !borrowed)
    await closeTicket(cards(), number, `Moved into #${String(card)}`);
  return {
    did: issues.length > 0 ? "moved" : "added",
    to: `#${String(card)}`,
  };
}

// Why the ticket may not go to To do (cards/readiness.ts).
async function ticketHeld(
  cards: Cards,
  number: number,
  text: string,
  ready: ReadyCheck | undefined,
) {
  if (!ready) return null;
  return await ready(text, { since: await writtenAt(cards, number) });
}

// The ticket goes to To do as it is; the issues it came from are closed as
// moved into it. What people said does not go with it.
async function handOffTicket(
  group: SortGroup,
  number: number,
  on: On,
  more: string,
): Promise<HandedOff> {
  const { store } = on;
  const connected = on.cards();
  const signals = group.signals.flatMap((id) => store.get("signals", id) ?? []);
  // A person's edit not on the issue yet: written before the card moves.
  await writeEdit(connected, group);
  const said = [group.title, ...signals.map((one) => one.text), more];
  const held = await ticketHeld(connected, number, said.join("\n\n"), on.ready);
  // All it needs is on it before it moves: Bolt may take it at once.
  if (group.type === "bug") await connected.setType?.(number, "bug");
  if (more) await connected.comment(number, more);
  await toBuild(connected, number, held);
  for (const signal of signals)
    store.put("signals", {
      ...signal,
      status: "fixed",
      to: `#${String(number)}`,
    });
  await movedInto(connected, issuesOf(signals), number);
  return { did: "card", to: `#${String(number)}` };
}

// One after the other, as each makes a card and changes the list. `done`
// takes them off the page together when the run ends; one that fails stays
// and says why, and the first failure is thrown once all were tried.
export async function handOffGroups<Done>(
  groups: readonly SortGroup[],
  on: On,
  finish: {
    done: (group: SortGroup, handed: HandedOff) => Done;
    failed: (group: SortGroup, why: string) => void;
  },
): Promise<Done[]> {
  const handed: [SortGroup, HandedOff][] = [];
  const failures: unknown[] = [];
  for (const group of groups)
    try {
      handed.push([group, await handOffGroup(group, on)]);
    } catch (error) {
      failures.push(error);
      finish.failed(
        group,
        error instanceof Error ? error.message : String(error),
      );
    }
  const done = handed.map(([group, one]) => finish.done(group, one));
  if (failures.length > 0) throw failures[0];
  return done;
}
