// "Tell me when this is done": words appear on the open page or go away, a
// card reaches a column, an address answers. It comes back as soon as it
// happens, when it goes wrong, or after the time chosen, and says what is
// there now. A command needs none of this: the shell already waits for it.
// With nothing named, only a time, it is a short pause (for an app to reload).

import { Refused } from "../../../refused.ts";
import { type Apps, linesOf } from "./app-lines.ts";

const EVERY_MS = 1_000;
// A card is read from the board, which has its limits.
const CARD_EVERY_MS = 15_000;
export const LONGEST_S = 600;
export const LONGEST_PAUSE_S = 30;
// So long nothing accepting the connection, and a wait on an address ends.
const NOTHING_THERE_S = 60;
const SHOWN = 1_500;

export type Waited = {
  words?: string;
  gone?: string;
  address?: string;
  card?: number;
  column?: string;
  seconds?: number;
};

export type Watched = {
  // What the open page says now.
  look?: () => Promise<string | null>;
  column?: (card: number) => Promise<string>;
  // The apps the factory started for the step, with what they wrote.
  apps?: Apps;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
};

// `nothing`: nothing accepts the connection at the address.
type Look = { done: boolean; there: string; nothing?: boolean };

const short = (text: string) =>
  text.length > SHOWN ? `${text.slice(0, SHOWN)}…` : text;

const flat = (text: string) => text.replace(/\s+/g, " ").toLowerCase();

async function onPage(asked: Waited, watched: Watched): Promise<Look> {
  const page = await watched.look?.();
  if (page === null || page === undefined)
    throw new Refused("No page is open: open it first, then wait.");
  const said = flat(page);
  const has = (words: string) => said.includes(flat(words));
  const done =
    (asked.words !== undefined && has(asked.words)) ||
    (asked.gone !== undefined && !has(asked.gone));
  return { done, there: `The page now:\n${short(page)}` };
}

// Only this computer's addresses: what an agent may not reach itself, the
// factory does not reach for it.
function local(address: string): URL {
  const url = new URL(address);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
    throw new Refused("Only an address on this computer can be waited for.");
  return url;
}

async function atAddress(url: URL): Promise<Look> {
  try {
    const answer = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(5_000),
    });
    return {
      done: answer.status < 500,
      there: `It answers ${String(answer.status)}.`,
    };
  } catch (error) {
    if (!refused(error)) return { done: false, there: "It does not answer." };
    return {
      done: false,
      nothing: true,
      there: "Nothing is running there yet, it may still be starting.",
    };
  }
}

// The ways a connection fails when nobody listens. Anything else (an answer
// that takes too long, a connection cut) means something is there.
const NOBODY = new Set([
  "ECONNREFUSED",
  "EADDRNOTAVAIL",
  "ENETUNREACH",
  "EHOSTUNREACH",
]);

// fetch keeps why in `cause`; a name with two addresses has one for each.
function refused(error: unknown): boolean {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause instanceof AggregateError)
    return cause.errors.every((one) => NOBODY.has(codeOf(one)));
  return NOBODY.has(codeOf(cause));
}

const codeOf = (error: unknown) =>
  error instanceof Error && "code" in error ? String(error.code) : "";

async function ofCard(asked: Waited, watched: Watched): Promise<Look> {
  if (!watched.column) throw new Refused("This project has no board.");
  const column = await watched.column(asked.card ?? 0);
  return {
    done: flat(column) === flat(asked.column ?? ""),
    there: `The card is in ${column}.`,
  };
}

function lookFor(asked: Waited, watched: Watched): () => Promise<Look> {
  if (asked.words !== undefined || asked.gone !== undefined)
    return () => onPage(asked, watched);
  if (asked.address !== undefined) {
    const url = local(asked.address);
    return () => atAddress(url);
  }
  if (asked.card !== undefined && asked.column !== undefined)
    return () => ofCard(asked, watched);
  throw new Refused(
    "Say what to wait for: `words`, `gone`, `address`, or `card` with `column`.",
  );
}

// Nothing named to wait for, only a time: a pause. Named in part (a card
// without its column) it is not one, and is refused (lookFor).
const isPause = (asked: Waited) =>
  asked.seconds !== undefined &&
  [asked.words, asked.gone, asked.address, asked.card, asked.column].every(
    (one) => one === undefined,
  );

async function pause(
  seconds: number,
  wait: (ms: number) => Promise<void>,
): Promise<string> {
  const paused = Math.min(seconds, LONGEST_PAUSE_S);
  await wait(paused * 1000);
  return `Paused for ${String(paused)} s.`;
}

// What the apps wrote, when a wait on the page or an address gives up: for
// an address, the app serving it.
function wrote(asked: Waited, watched: Watched): string {
  const onPage = asked.words !== undefined || asked.gone !== undefined;
  if (!onPage && asked.address === undefined) return "";
  const apps = watched.apps?.() ?? [];
  const port = onPage ? null : Number(new URL(asked.address ?? "").port);
  const meant =
    port === null ? apps : apps.filter((app) => app.ports.includes(port));
  return meant.length > 0 ? `\n\n${linesOf(meant)}` : "";
}

export async function waitFor(
  asked: Waited,
  watched: Watched,
): Promise<string> {
  const wait =
    watched.wait ??
    ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  const now = watched.now ?? Date.now;
  const seconds = Math.min(Math.max(asked.seconds ?? 60, 1), LONGEST_S);
  if (isPause(asked)) return await pause(seconds, wait);
  return await untilDone(asked, watched, { seconds, wait, now });
}

async function untilDone(
  asked: Waited,
  watched: Watched,
  {
    seconds,
    wait,
    now,
  }: {
    seconds: number;
    wait: (ms: number) => Promise<void>;
    now: () => number;
  },
): Promise<string> {
  const look = lookFor(asked, watched);
  const every = asked.card === undefined ? EVERY_MS : CARD_EVERY_MS;
  const started = now();
  // Since when nothing has accepted the connection, without a break.
  let nothingSince: number | null = null;
  for (;;) {
    const found = await look();
    const took = Math.round((now() - started) / 1000);
    if (found.done)
      return `It happened after ${String(took)} s. ${found.there}`;
    nothingSince = found.nothing ? (nothingSince ?? now()) : null;
    const nothingThere =
      nothingSince !== null && now() - nothingSince >= NOTHING_THERE_S * 1000;
    if (nothingThere || took >= seconds)
      return `Not yet after ${String(took)} s. ${found.there}${wrote(asked, watched)}`;
    await wait(every);
  }
}
