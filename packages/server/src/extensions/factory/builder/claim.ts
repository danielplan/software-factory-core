// What the card says about who builds it: the "started" comment, with the
// factory's name hidden in it, written by the factory that has the card. The
// claim itself is a git ref (claims.ts), taken before anything is written;
// the comment tells people and the board's signs, also on other computers:
// the first start since the factory last let go of the card (any other note:
// review ready, stuck, moved back …). The factory also assigns its account
// to the card, so people see who builds it.

import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Cards } from "../../../cards/cards.ts";
import { type CodeHostCall, directly } from "../../../code-host-calls.ts";
import { readNote, REPORTS } from "./protocol.ts";

const BUILDER = /<!-- software-factory:builder (\S+) -->/;

// The start comment's text with the factory's name hidden in it.
export function withBuilder(text: string, builder: string): string {
  return `${text.trimEnd()}\n\n<!-- software-factory:builder ${builder} -->`;
}

export function builderOf(body: string): string | null {
  return BUILDER.exec(body)?.[1] ?? null;
}

// The notes that do not hand the card over: a start, and the reports.
const KEEPS_CLAIM: ReadonlySet<string> = new Set(["started", ...REPORTS]);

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
    return note !== null && !KEEPS_CLAIM.has(note);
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
  cards: Pick<Cards, "move" | "markStuck" | "assign">;
  say: (text: string, note: "started") => Promise<void>;
  onActivity: (line: string) => void;
  me?: string;
  // Each call to the board, tried again when GitHub fails for a moment.
  call?: CodeHostCall;
};

// The card, claimed already, moved to In progress with this factory's start.
export async function startCard(tools: Starting): Promise<void> {
  const { card, cards, me } = tools;
  const call = tools.call ?? directly;
  const started = "The builder started on this card.";
  await call(() => cards.move(card.number, "doing"));
  await call(() =>
    tools.say(me ? withBuilder(started, me) : started, "started"),
  );
  if (card.stuck) await call(async () => cards.markStuck?.(card.number, false));
  // Who builds it, shown on the board; the build goes on without it.
  await cards.assign?.(card.number).catch((error: unknown) => {
    tools.onActivity(
      `Could not assign card #${String(card.number)}: ${String(error)}`,
    );
  });
}
