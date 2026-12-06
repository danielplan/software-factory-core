// The prototype on a phone follows the factory's board. The factory's QR
// code opens the app with what it needs in its address (after `/--/` in
// Expo Go): `variant=<key>`, the variant to show first, and
// `factory=<address>`, where the phone asks the factory which variant to
// show. The phone says it opened (`POST <factory>/opened`), then asks again
// and again (`GET <factory>?turn=…`): each answer comes as soon as the team
// presses "Show on your phone" on another variant, or after a while with
// nothing new. Without `factory=` (a phone the factory cannot reach, or the
// browser on the factory's own page), only the first variant counts.

/** The values in an address's query (`?a=1&b=2`), read by hand: React Native's URL has no searchParams. */
export function valuesIn(address: string): Record<string, string> {
  const query = address.split('?')[1]?.split('#')[0] ?? '';
  const values: Record<string, string> = {};
  for (const pair of query.split('&')) {
    const [name, value = ''] = pair.split('=');
    if (!name) continue;
    try {
      values[decodeURIComponent(name)] = decodeURIComponent(
        value.replaceAll('+', ' '),
      );
    } catch {
      // A value that cannot be read is left out.
    }
  }
  return values;
}

type Answer = { variant: string | null; turn: number };

const isAnswer = (data: unknown): data is Answer =>
  typeof data === 'object' &&
  data !== null &&
  typeof (data as Answer).turn === 'number';

/** Waits a while before asking again after a failed question. */
const pause = (ms: number) =>
  new Promise<void>((done) => {
    setTimeout(done, ms);
  });

// This phone, the same for each code scanned while the app runs.
const phone = Math.random().toString(36).slice(2, 10);

export type BoardLink = {
  /** The address the app was opened with. */
  opened: string;
  /** Shows a variant. */
  show: (variant: string) => void;
  /** The phone's own name, for the board ("On Anna's iPhone"); may be empty. */
  name: string;
  /** How long to wait after a question failed (the phone lost the network). */
  retryMs?: number;
};

/** Follows the board; gives back how to stop. */
export function followBoard({
  opened,
  show,
  name,
  retryMs = 3000,
}: BoardLink): () => void {
  const values = valuesIn(opened);
  const first = values.variant ?? '';
  if (first) show(first);
  const factory = values.factory;
  if (!factory) return () => undefined;
  const state = { stopped: false, turn: -1, shown: first };
  // An answer that comes after the stop (another code was scanned) is left.
  const going = () => !state.stopped;
  void fetch(`${factory}/opened`, {
    method: 'POST',
    // Plain text, so a page on another address needs no question first.
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ variant: first, phone, name }),
  }).catch(() => undefined);
  const ask = `${factory}?phone=${phone}&name=${encodeURIComponent(name)}`;
  void (async () => {
    while (!state.stopped) {
      try {
        const reply = await fetch(`${ask}&turn=${String(state.turn)}`);
        // The link ended (the factory started again): scan the code again.
        if (reply.status === 404) return;
        const answer: unknown = await reply.json();
        if (!isAnswer(answer)) throw new Error('Not understood.');
        state.turn = answer.turn;
        const next = answer.variant;
        if (next && next !== state.shown && going()) {
          state.shown = next;
          show(next);
        }
      } catch {
        await pause(retryMs);
      }
    }
  })();
  return () => {
    state.stopped = true;
  };
}
