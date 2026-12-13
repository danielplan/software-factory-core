// What the buttons do with the issues in a thing (signals from the board's
// Backlog): Hand off moves the issue itself to To do, with Bolt's plan as
// its agreed plan; with several, the oldest is the card and the others are
// closed with "Moved into #N". Add to #N closes them the same way, Dismiss
// with "Dismissed by Sieve: <why>". A board that cannot close an issue
// leaves it open there: the signal is handled in Kobble only.

import type { KobbleSignal, KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";

type Issue = NonNullable<KobbleSignal["issue"]>;
type FromIssue = KobbleSignal & { issue: Issue };

// The signals that are issues, the oldest first.
export function issuesOf(signals: KobbleSignal[]): FromIssue[] {
  return signals
    .filter((one): one is FromIssue => one.source === "backlog" && !!one.issue)
    .sort((a, b) => a.issue.number - b.issue.number);
}

// The issue, closed as not planned with one line on it first; left alone
// when the board cannot close.
async function closeWith(
  cards: Cards,
  number: number,
  line: string,
): Promise<void> {
  if (!cards.close) return;
  await cards.comment(number, line);
  await cards.close(number, "not-needed");
}

// These issues moved into the card (#N): closed, with that line on each.
export async function movedInto(
  cards: Cards,
  issues: FromIssue[],
  card: number,
): Promise<void> {
  for (const { issue } of issues)
    if (issue.number !== card)
      await closeWith(cards, issue.number, `Moved into #${String(card)}`);
}

// These issues dismissed: closed, one line on each.
export async function dismissedIssues(
  cards: (() => Cards) | undefined,
  issues: FromIssue[],
  why: string,
): Promise<void> {
  if (!cards || issues.length === 0) return;
  const line = `Dismissed by Sieve: ${why.replaceAll(/\s+/g, " ").trim()}`;
  const connected = cards();
  for (const { issue } of issues)
    await closeWith(connected, issue.number, line);
}

// Hand off with issues in it: the oldest issue is the card (moved to To do,
// with the plan as its agreed plan, written first so the builder never
// takes it without), the other signals go to it as a comment, and the other
// issues are closed as moved into it. Answers the signals as handled, and
// what is left to do on the board for the others.
export async function handOffIssues(
  store: KobbleStore,
  signals: KobbleSignal[],
  cards: () => Cards,
  plan: string | null,
  told: (signals: KobbleSignal[]) => string,
): Promise<{ card: number; signals: KobbleSignal[] }> {
  const [first] = issuesOf(signals);
  if (!first) throw new Refused("There is no issue to hand off.");
  const card = first.issue.number;
  const connected = cards();
  if (plan) await connected.writePlan(card, plan);
  await connected.move(card, "todo");
  const rest = signals.filter((one) => one.id !== first.id);
  if (rest.length > 0)
    await connected.comment(
      card,
      `More of the same, from Signals:\n\n${told(rest)}`,
    );
  const handled = signals.map((one) =>
    store.put("signals", { ...one, status: "fixed", to: `#${String(card)}` }),
  );
  await movedInto(connected, issuesOf(rest), card);
  return { card, signals: handled };
}
