// "Tell me when this is done": words appear on the open page or go away, a
// card reaches a column, an address answers. It comes back as soon as it
// happens, when it goes wrong, or after the time chosen, and says what is
// there now. A command needs none of this: the shell already waits for it.

import { Refused } from "../../../refused.ts";

const EVERY_MS = 1_000;
// A card is read from the board, which has its limits.
const CARD_EVERY_MS = 15_000;
export const LONGEST_S = 600;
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
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
};

type Look = { done: boolean; there: string };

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
  } catch {
    return { done: false, there: "It does not answer." };
  }
}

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

export async function waitFor(
  asked: Waited,
  watched: Watched,
): Promise<string> {
  const wait =
    watched.wait ??
    ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  const now = watched.now ?? Date.now;
  const seconds = Math.min(Math.max(asked.seconds ?? 60, 1), LONGEST_S);
  const look = lookFor(asked, watched);
  const every = asked.card === undefined ? EVERY_MS : CARD_EVERY_MS;
  const started = now();
  for (;;) {
    const found = await look();
    const took = Math.round((now() - started) / 1000);
    if (found.done)
      return `It happened after ${String(took)} s. ${found.there}`;
    if (took >= seconds)
      return `Not yet after ${String(took)} s. ${found.there}`;
    await wait(every);
  }
}
