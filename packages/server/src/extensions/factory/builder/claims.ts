// Who works on a card, or in a working copy, right now: one at a time, also
// between two Kobbles on one computer. A claim is a file in the copies'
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
import { runsFileIn } from "./build-runs.ts";
import { stopLeftoversIn } from "./leftovers.ts";
import { withRunsLock } from "./run-lock.ts";

const TOUCH_MS = 5_000;
const STALE_MS = 10 * 60_000;
export const CLAIM_POLL_MS = 1_000;

// The claims folder of a factory's working copies.
export const claimsIn = (copies: string) => join(copies, "claims");

// What the jobs keep beside their working copies: their runs and claims.
export const keptBeside = (copies: string) => ({
  runs: runsFileIn(copies),
  claims: claimsIn(copies),
});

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
  for (const name of names) {
    const claim = await waitFor(join(folder, name), pollMs, () => {
      found.waited = true;
      onWait(name);
    });
    releases.push(claim.release);
    if (claim.tookOver) found.left.push(name);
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

// A job's claim on its card and its working copy (none: nothing is claimed).
// A copy a Kobble that is gone left claimed may still have its session
// running: it is stopped first.
export async function claimForJob(
  folder: string | undefined,
  card: number,
  copy: { name: string; path: () => Promise<string> },
  onActivity: (line: string) => void,
  pollMs?: number,
): Promise<Claimed> {
  if (folder === undefined)
    return { waited: false, left: [], release: () => undefined };
  const held = await claimAll(
    folder,
    [`card-${String(card)}`, copy.name],
    (name) => {
      onActivity(
        name === copy.name
          ? `Another session is working in ${name}: waiting until it is done`
          : `Another Kobble is working on #${String(card)}: waiting until it is done`,
      );
    },
    pollMs,
  );
  if (held.left.includes(copy.name))
    await stopLeftoversIn(await copy.path(), onActivity);
  return held;
}
