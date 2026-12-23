// Which job on this computer works on a card (and so in its folder) right
// now: one at a time, also between two Kobbles here, which have the same
// claim where the code lives (claims.ts). A claim is a file in the copies'
// folder naming the process that holds it, touched while it is held. One
// whose process is gone, or that was not touched for long (the computer
// restarted and another program got its number), is taken over.

import {
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";

import { alive } from "../../../processes.ts";
import { stopLeftoversIn } from "./leftovers.ts";
import { withRunsLock } from "./run-lock.ts";

const TOUCH_MS = 5_000;
const STALE_MS = 10 * 60_000;
export const CLAIM_POLL_MS = 1_000;

// The claims folder of a factory's working copies, and a card's claim.
export const claimsIn = (copies: string) => join(copies, "claims");
export const cardClaim = (number: number) => `card-${String(number)}`;

// Takes the claim: how to give it back, and whether one left behind was
// taken over; null while somebody else holds it.
export function claimFile(
  file: string,
): { release: () => void; tookOver: boolean } | null {
  mkdirSync(dirname(file), { recursive: true });
  return withRunsLock(file, () => {
    const holder = holderOf(file);
    if (holder === "held") return null;
    const mine = `${String(process.pid)} ${randomUUID()}`;
    writeFileSync(file, mine);
    const touch = setInterval(() => {
      const now = new Date();
      try {
        utimesSync(file, now, now);
      } catch {
        // Gone: nothing to keep.
      }
    }, TOUCH_MS);
    touch.unref();
    return {
      tookOver: holder === "left",
      release: () => {
        clearInterval(touch);
        if (read(file) === mine) rmSync(file, { force: true });
      },
    };
  });
}

// Whether a claim is held now.
export const claimed = (file: string): boolean => holderOf(file) === "held";

const read = (file: string): string | null => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
};

// Nobody ("free"), a live holder ("held"), or one that is gone ("left").
function holderOf(file: string): "free" | "held" | "left" {
  const held = read(file);
  if (held === null) return "free";
  const pid = Number(held.trim().split(" ")[0]);
  try {
    const fresh = Date.now() - statSync(file).mtimeMs < STALE_MS;
    // Still empty: its holder is between making and writing it.
    if (!pid) return fresh ? "held" : "left";
    return fresh && alive(pid) ? "held" : "left";
  } catch {
    return "free";
  }
}

export type Claimed = {
  // Somebody else held one of them first.
  waited: boolean;
  // The names whose holder was gone without giving them back.
  left: string[];
  release: () => void;
};

// Takes every one of the names, in the order given (the same order
// everywhere, so two never wait for each other), waiting for who holds one.
export async function claimAll(
  folder: string,
  names: string[],
  onWait: (name: string) => void = () => undefined,
  pollMs = CLAIM_POLL_MS,
): Promise<Claimed> {
  const releases: (() => void)[] = [];
  const release = () => {
    for (const one of releases.splice(0).reverse()) one();
  };
  const found: Claimed = { waited: false, left: [], release };
  try {
    for (const name of names) {
      const claim = await waitFor(join(folder, name), pollMs, () => {
        found.waited = true;
        onWait(name);
      });
      releases.push(claim.release);
      if (claim.tookOver) found.left.push(name);
    }
  } catch (error) {
    release();
    throw error;
  }
  return found;
}

// The claim on the file, once nobody else holds it; `onWait` hears once
// that somebody does.
async function waitFor(file: string, pollMs: number, onWait: () => void) {
  let told = false;
  for (;;) {
    const claim = claimFile(file);
    if (claim) return claim;
    if (!told) onWait();
    told = true;
    await new Promise((done) => setTimeout(done, pollMs));
  }
}

// Runs a job's work holding its card's claim (no folder: nothing is claimed).
// A job that had to wait does nothing and answers `otherwise`: the card may
// have changed meanwhile, so the board is read again first. A card a Kobble
// that is gone left claimed may still have its session running in the card's
// folder: it is stopped first.
export async function withJobClaim<T>(
  job: {
    folder: string | undefined;
    card: number;
    path: () => Promise<string>;
    onActivity: (line: string) => void;
    pollMs: number | undefined;
  },
  otherwise: T,
  work: () => Promise<T>,
): Promise<T> {
  const { folder, card, onActivity } = job;
  if (folder === undefined) return await work();
  const held = await claimAll(
    folder,
    [cardClaim(card)],
    () => {
      onActivity(`Waiting for another Kobble to finish #${String(card)}`);
    },
    job.pollMs,
  );
  try {
    if (held.waited) return otherwise;
    if (held.left.length > 0)
      await stopLeftoversIn(await job.path(), onActivity);
    return await work();
  } finally {
    held.release();
  }
}
