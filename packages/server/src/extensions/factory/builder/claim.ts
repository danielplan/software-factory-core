// Which factory has a card. More than one factory may watch the same board
// (the team's computer and the owner's, say), and each sees a card in To do
// at the same moment. Each takes it by saying it started, with its own name
// hidden in that comment; the first start since the factory last let go of
// the card (any other note: review ready, stuck, moved back …) wins, and
// every other factory leaves the card, now and after a restart. The winner
// also assigns its account to the card, so people see who builds it; the
// claim itself is the comment, since two factories may share one account.

import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Cards } from "../../../cards/cards.ts";
import { type CodeHostCall, directly } from "./code-host-calls.ts";
import { readNote } from "./protocol.ts";

const BUILDER = /<!-- software-factory:builder (\S+) -->/;

// How long a factory waits after saying it started before it reads the card
// again: the other factory's start, written at the same moment, shows by
// then.
export const CLAIM_SETTLE_MS = 4000;

// The start comment's text with the factory's name hidden in it.
export function withBuilder(text: string, builder: string): string {
  return `${text.trimEnd()}\n\n<!-- software-factory:builder ${builder} -->`;
}

export function builderOf(body: string): string | null {
  return BUILDER.exec(body)?.[1] ?? null;
}

// The notes that only report, and do not hand the card over.
const REPORTS = new Set(["started", "progress", "paused", "held", "replied"]);

// Who took the card in its current round: the name in the first start since
// the factory's last other note; null when that start names nobody (an
// older factory's); undefined when nobody started it in this round.
export function claimOf(
  thread: readonly { body: string }[],
): string | null | undefined {
  const first = claimingStart(thread);
  return first === undefined ? undefined : builderOf(first.body);
}

// The start that took the card in its current round, if any.
export function claimingStart<M extends { body: string }>(
  thread: readonly M[],
): M | undefined {
  const lastOther = thread.findLastIndex((m) => {
    const note = readNote(m.body);
    return note !== null && !REPORTS.has(note);
  });
  return thread
    .slice(lastOther + 1)
    .find((m) => readNote(m.body) === "started");
}

// Whether a card someone started is another factory's: a start naming
// another factory. A start that names nobody (an older factory's) is
// treated as this one's, as before.
export function takenByAnother(
  thread: readonly { body: string }[],
  me: string | undefined,
): boolean {
  const claim = claimOf(thread);
  return me !== undefined && typeof claim === "string" && claim !== me;
}

// This factory's name, kept beside its working copies so it stays the same
// across restarts.
export function builderIdIn(folder: string): string {
  const file = join(folder, "builder-id");
  if (existsSync(file)) {
    const kept = readFileSync(file, "utf8").trim();
    if (/^\S+$/.test(kept)) return kept;
  }
  const made = randomUUID();
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, `${made}\n`);
  return made;
}

type Starting = {
  card: { number: number; stuck: boolean };
  cards: Pick<
    Cards,
    "show" | "move" | "markStuck" | "assign" | "deleteComment"
  >;
  say: (text: string, note: "started") => Promise<void>;
  onActivity: (line: string) => void;
  me?: string;
  // Takes this factory's status line off the card (status-keeper.ts).
  dropStatus?: () => Promise<void>;
  wait?: (ms: number) => Promise<void>;
  // Each call to the board, tried again when GitHub fails for a moment.
  call?: CodeHostCall;
};

// The card moved to In progress with this factory's start; why it is left
// when another factory's start came first (none: this one has it).
export async function startCard(tools: Starting): Promise<string | null> {
  const { card, cards, me } = tools;
  const call = tools.call ?? directly;
  const started = "The builder started on this card.";
  await call(() => cards.move(card.number, "doing"));
  await call(() =>
    tools.say(me ? withBuilder(started, me) : started, "started"),
  );
  if (me !== undefined && !(await firstToStart(tools, me))) {
    await leaveClaim(tools, me);
    return "Another factory started this card first.";
  }
  if (card.stuck) await call(async () => cards.markStuck?.(card.number, false));
  // Who builds it, shown on the board; the build goes on without it.
  await cards.assign?.(card.number).catch((error: unknown) => {
    tools.onActivity(
      `Could not assign card #${String(card.number)}: ${String(error)}`,
    );
  });
  return null;
}

// Whether this factory's start is the card's first in this round, read
// again once another factory's start at the same moment would show.
async function firstToStart(tools: Starting, me: string): Promise<boolean> {
  const wait =
    tools.wait ??
    ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  await wait(CLAIM_SETTLE_MS);
  const call = tools.call ?? directly;
  const { comments } = await call(() => tools.cards.show(tools.card.number));
  const first = claimOf(comments);
  if (first === me || first === undefined) return true;
  tools.onActivity(
    `Another factory started card #${String(tools.card.number)} first: left to it`,
  );
  return false;
}

// The factory that lost takes away what it wrote when it took the card: its
// status line and its start, so the card shows only the builder that has
// it. Who won does not change: the winner's start is first with or without
// this one. A deletion that fails is noted; the factory leaves the card all
// the same.
async function leaveClaim(tools: Starting, me: string): Promise<void> {
  const { card, cards } = tools;
  // Not tried again: a deletion that went through must not be repeated, or
  // it would take an earlier start of this factory's away.
  const attempts: [string, () => Promise<void>][] = [
    ["status", async () => tools.dropStatus?.()],
    [
      "start",
      async () =>
        cards.deleteComment?.(
          card.number,
          (body) => readNote(body) === "started" && builderOf(body) === me,
        ),
    ],
  ];
  for (const [what, take] of attempts) {
    try {
      await take();
    } catch (error) {
      tools.onActivity(
        `Could not take away its ${what} on card #${String(card.number)}: ${String(error)}`,
      );
    }
  }
}
