// Claude's usage limit: a run that stops because the account hit it is a
// pause, not a failure. The factory waits until the limit resets and then
// carries on by itself. Claude says when it resets in the owner's words
// ("You've hit your session limit · resets 7:50pm (Europe/Rome)") or, in
// older versions, as a time stamp ("Claude AI usage limit reached|1763491800").

import { hiccup, OverLimit, overLimit, Slow } from "../../../refused.ts";
import { type PauseReason, pausedComment } from "./protocol.ts";

const LIMIT = /hit your [\w-]*\s?limit|usage limit reached|rate[_ ]limit/i;
// "resets 7:50pm (Europe/Rome)", "resets 19:50", "resets 7pm".
const RESETS = /resets (?:at )?(\d{1,2})(?::(\d\d))? ?(am|pm)?/i;
const ZONE = /\(([\w/+-]+)\)/;
const STAMP = /\|(\d{10})\b/;
// Waited when Claude does not say when it resets, and added after the reset
// so the first try does not land a moment too early.
const UNKNOWN_MS = 60 * 60_000;
const MARGIN_MS = 2 * 60_000;

// When the factory may try again, or null when the error is not the limit.
export function usageLimitUntil(error: string, now: Date): Date | null {
  if (!LIMIT.test(error)) return null;
  const stamp = STAMP.exec(error);
  if (stamp) return new Date(Number(stamp[1]) * 1000 + MARGIN_MS);
  const said = RESETS.exec(error);
  if (!said) return new Date(now.getTime() + UNKNOWN_MS);
  let hour = Number(said[1]) % 12;
  const half = said[3]?.toLowerCase();
  if (half === "pm") hour += 12;
  if (!half) hour = Number(said[1]);
  const minute = Number(said[2] ?? "0");
  const at = nextTime(hour, minute, ZONE.exec(error)?.[1], now);
  return new Date(at.getTime() + MARGIN_MS);
}

// The next moment after now when the clock in that time zone (the
// computer's own when none) shows hour:minute.
function nextTime(
  hour: number,
  minute: number,
  zone: string | undefined,
  now: Date,
): Date {
  for (let day = 0; day <= 1; day++) {
    const local = partsIn(now, zone);
    const wall = Date.UTC(
      local.year,
      local.month - 1,
      local.day + day,
      hour,
      minute,
    );
    const guess = new Date(wall - offsetAt(new Date(wall), zone));
    // Near a clock change the offset differs at the result: once more.
    const at = new Date(wall - offsetAt(guess, zone));
    if (at.getTime() > now.getTime()) return at;
  }
  return new Date(now.getTime() + UNKNOWN_MS);
}

type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function partsIn(date: Date, zone: string | undefined): Parts {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
  } catch {
    return partsIn(date, undefined);
  }
  const value = (type: string) =>
    Number(format.formatToParts(date).find((p) => p.type === type)?.value);
  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
    second: value("second"),
  };
}

// How far the zone's clock is ahead of UTC at that moment, in ms.
function offsetAt(date: Date, zone: string | undefined): number {
  const p = partsIn(date, zone);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wall - Math.floor(date.getTime() / 1000) * 1000;
}

// The time in the owner's words, in the zone Claude named.
export function clockOf(date: Date, zone?: string): string {
  try {
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: zone,
    });
  } catch {
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

// Claude's usage limit stopped a run: the job ends, and the card waits
// until then, and so does every other card (onlyThisCard false). GitHub
// too slow to answer pauses only its card. text says why, on the card;
// why says it on the Factory page while every card waits; reason is the
// same, kept in the card's note for the page to put in its own words.
export class Paused extends Error {
  readonly until: Date;
  readonly text: string;
  readonly onlyThisCard: boolean;
  readonly why: string;
  readonly reason: PauseReason;
  // The card already says this wait: nothing new is written on it.
  quiet = false;
  constructor(
    until: Date,
    text: string = pausedText(until),
    onlyThisCard = false,
    why = "Claude's usage limit is reached",
    reason: PauseReason = "usage-limit",
  ) {
    super(`Paused until ${until.toISOString()}`);
    this.until = until;
    this.text = text;
    this.onlyThisCard = onlyThisCard;
    this.why = why;
    this.reason = reason;
  }

  // The note on the card: why, and when it carries on by itself.
  comment(): string {
    return pausedComment(this.text, this.until, this.reason);
  }
}

// How long a card waits when GitHub did not answer in time, before the
// factory carries on with it by itself.
export const SLOW_WAIT_MS = 10 * 60_000;

// GitHub did not answer in time: a pause, not a stuck card.
export function slowPause(now: Date): Paused {
  const until = new Date(now.getTime() + SLOW_WAIT_MS);
  return new Paused(
    until,
    `Paused: GitHub didn't answer in time. The factory carries on with this card by itself at about ${clockOf(until)}; what is done so far is kept. Nothing to do; a comment here makes it try sooner.`,
    true,
    "GitHub didn't answer in time",
    "github-slow",
  );
}

// How long every card waits when GitHub's hourly limit is used up and
// GitHub did not say until when.
export const OVER_LIMIT_WAIT_MS = 15 * 60_000;

// GitHub's hourly limit for this account is used up (the factories on this
// computer share it): every card waits until it fills up again, and the
// work done so far is kept. Asking again at once only keeps it closed.
export function overLimitPause(until: Date | null, now: Date): Paused {
  const at =
    until && until > now ? until : new Date(now.getTime() + OVER_LIMIT_WAIT_MS);
  return new Paused(
    at,
    `Paused: GitHub's hourly limit for this account is used up. The factory carries on with this card by itself at about ${clockOf(at)}; what is done so far is kept. Nothing to do.`,
    false,
    "GitHub's hourly limit for this account is used up",
    "github-limit",
  );
}

// A step's error as what it means for the card: GitHub too slow or over
// its limit is a pause, never a stuck card; anything else stays as it is.
export function pauseOf(error: unknown, now: Date): unknown {
  if (error instanceof Slow) return slowPause(now);
  if (error instanceof OverLimit) return overLimitPause(error.until, now);
  if (error instanceof Error && overLimit(error.message))
    return overLimitPause(null, now);
  if (error instanceof Error && hiccup(error.message)) return slowPause(now);
  return error;
}

// How long a card waits when Claude could not be reached (a lookup that
// failed, a connection that dropped, often right after the computer woke
// from sleep) and the build's own tries did not help.
export const UNREACHABLE_WAIT_MS = 10 * 60_000;

// Claude Code's and Node's words for the way to Claude being gone: an
// address lookup that failed, a connection that dropped or timed out.
const UNREACHABLE_WORDS = new RegExp(
  [
    "ENOTFOUND",
    "EAI_AGAIN",
    "ECONNRESET",
    "ECONNREFUSED",
    "ETIMEDOUT",
    "ENETUNREACH",
    "EHOSTUNREACH",
    "ENETDOWN",
    "getaddrinfo",
    "Unable to connect to API",
    "fetch failed",
    "socket hang up",
    "network is unreachable",
    "Could not resolve host",
    "API Error: (Connection error|Request timed out)",
  ].join("|"),
  "i",
);

// Whether a run's error says Claude could not be reached.
export function unreachable(error: string | undefined): boolean {
  return UNREACHABLE_WORDS.test(error ?? "");
}

// Claude could not be reached, and asking again did not help: only this
// card waits, and the work done so far is kept.
export function unreachablePause(now: Date): Paused {
  const until = new Date(now.getTime() + UNREACHABLE_WAIT_MS);
  return new Paused(
    until,
    `Paused: Claude could not be reached (the network may be down, or the computer just woke up). The factory carries on with this card by itself at about ${clockOf(until)}, in the same conversation; what is done so far is kept. Nothing to do; a comment here makes it try sooner.`,
    true,
    "Claude could not be reached",
    "claude-unreachable",
  );
}

// The run's error as a pause when it is Claude's usage limit, or Claude out
// of reach.
export function pauseOn(error: string | undefined, now: Date): void {
  const until = usageLimitUntil(error ?? "", now);
  if (until) throw new Paused(until);
  if (unreachable(error)) throw unreachablePause(now);
}

export function pausedText(until: Date): string {
  return `Paused: Claude's usage limit is reached. The factory carries on with this card by itself once it resets, at about ${clockOf(until)}. Nothing to do; a comment here makes it try sooner.`;
}

// Every card waits until then, and why (board-work.ts).
export type Pause = { until: Date; why: string };

// The wait every card shares while Claude's limit, or GitHub's, is reached:
// no new job starts before it ends (board-work.ts). Carry on now ends it
// at once (card-controls.ts).
export class SharedWait {
  private pause: Pause | null = null;
  private timer: NodeJS.Timeout | null = null;

  // `over` is called as the wait ends, so the cards are tried again then
  // and their notes never run out before the next timed reading.
  set(pause: Pause, over?: () => void): void {
    this.clear();
    this.pause = pause;
    const ms = pause.until.getTime() - Date.now();
    if (!over || ms <= 0) return;
    this.timer = setTimeout(over, ms);
    this.timer.unref();
  }

  clear(): void {
    this.forget();
    this.pause = null;
  }

  // The reading at the end is not made (the board's work stops); the wait
  // itself stays.
  forget(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  // The Factory page's words while every card waits; null once it is over.
  words(now: Date): string | null {
    return pauseWords(this.pause, now);
  }
}

// The Factory page's words while every card waits; null once it is over.
export function pauseWords(pause: Pause | null, now: Date): string | null {
  if (!pause || pause.until.getTime() <= now.getTime()) return null;
  return `Paused until ${clockOf(pause.until)}: ${pause.why}.`;
}
