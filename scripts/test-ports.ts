// The ports the tests listen on. Test files run side by side, each in a
// process of its own, and two full runs may go on at once, so a process
// holds its ports before it uses them: it listens on one port of the block,
// which no other process can then do, until it ends.
//
// Blocks are a hundred ports, below the range the system hands out by itself
// (from 32768), so no other program is given one of them by chance.

import { writeFileSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { join } from "node:path";

// The port of a block that marks it as held. No test listens on it.
const HOLD = 60;

const listening = (port: number) =>
  new Promise<Server | null>((done) => {
    const server = createServer();
    server.once("error", () => {
      done(null);
    });
    server.listen(port, "127.0.0.1", () => {
      done(server);
    });
  });

async function isFree(port: number): Promise<boolean> {
  const server = await listening(port);
  if (!server) return false;
  await new Promise((done) => server.close(done));
  return true;
}

// Holds the block from `first`, when no other process does and the ports
// named are free.
async function hold(first: number, used: number[]): Promise<boolean> {
  const held = await listening(first + HOLD);
  if (!held) return false;
  const answers = await Promise.all(used.map(isFree));
  if (answers.every(Boolean)) {
    held.unref();
    return true;
  }
  held.close();
  return false;
}

// The ports within a block of its own that a test names beforehand.
const NAMED = [0, 1, 2, 10, 50, 70, 71, 72, 98, 99];

// The first port of a block between 10000 and 19999 that is this process's,
// looked for from a place of its own so that processes rarely meet.
async function ownBlock(): Promise<number> {
  for (let tried = 0; tried < 100; tried += 1) {
    const first = 10_000 + ((process.pid + tried) % 100) * 100;
    const used = NAMED.map((offset) => first + offset);
    if (await hold(first, used)) return first;
  }
  throw new Error("No free block of ports between 10000 and 19999.");
}

let named: Promise<number> | undefined;

// The first port of this process's block for tests whose server needs its
// port named beforehand.
export function ownPorts(): Promise<number> {
  named ??= ownBlock();
  return named;
}

let spare: number[] = [];

// A port nothing listens on, never given out twice and to no other process.
export async function freePort(): Promise<number> {
  for (;;) {
    const port = spare.shift();
    if (port === undefined) {
      const first = await ownBlock();
      spare = Array.from({ length: HOLD }, (_, offset) => first + offset);
    } else if (await isFree(port)) return port;
  }
}

// The copy places (builder/copy-env.ts) and their ports: place 1 starts at
// port 20000, each place has a hundred. The tests take theirs from place 25
// up, since a factory on this computer gives its copies the lowest ones.
const FIRST_PLACE = 25;
// Every test file running holds one share of them, four at once per run. The
// shares are small, so that many test processes find places: this leaves 24
// sets, for several cards' full runs side by side (with 8 each, 12 sets ran
// out).
const PLACES_EACH = 4;
const LAST_PLACE = 120;
export const portOf = (place: number) => 20_000 + (place - 1) * 100;

// How long a test process waits for a set, and how often it looks. Another
// test file ends every few seconds; the limit on time is each test's own
// (test-flags.mjs), so waiting before the first one fails nothing.
const WAIT_MS = 5 * 60_000;
const LOOK_EVERY_MS = 500;

// Tries until it works, for as long as `within`.
export async function tryFor(
  attempt: () => Promise<boolean>,
  within: number,
  every: number,
): Promise<boolean> {
  const until = performance.now() + within;
  while (!(await attempt())) {
    if (performance.now() >= until) return false;
    await new Promise((done) => setTimeout(done, every));
  }
  return true;
}

type Waiting = {
  // Whether the set from this place is this process's now.
  take?: (first: number, mine: number[]) => Promise<boolean>;
  waitMs?: number;
  everyMs?: number;
};

const takeSet = (first: number, mine: number[]) =>
  hold(
    portOf(first),
    mine.flatMap((place) => [portOf(place) + 98, portOf(place) + 99]),
  );

// Marks every place but those of one set nobody else holds as held in the
// places folder, when there is such a set.
async function holdSet(
  folder: string,
  take: NonNullable<Waiting["take"]>,
): Promise<boolean> {
  for (
    let first = FIRST_PLACE;
    first + PLACES_EACH - 1 <= LAST_PLACE;
    first += PLACES_EACH
  ) {
    const mine = Array.from({ length: PLACES_EACH }, (_, more) => first + more);
    if (!(await take(first, mine))) continue;
    for (let place = 1; place <= LAST_PLACE; place += 1)
      if (!mine.includes(place))
        writeFileSync(join(folder, String(place)), folder);
    return true;
  }
  return false;
}

// Gives this process a few places of its own in its places folder, waiting
// while the test runs of other cards hold them all.
export async function holdPlaces(
  folder: string,
  { take = takeSet, waitMs = WAIT_MS, everyMs = LOOK_EVERY_MS }: Waiting = {},
): Promise<void> {
  if (!(await tryFor(() => holdSet(folder, take), waitMs, everyMs)))
    throw new Error("No free copy places for this test process.");
}
