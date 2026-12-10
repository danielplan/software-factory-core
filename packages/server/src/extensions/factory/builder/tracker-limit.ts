// The tracker's limit on what one account may ask, as the board work sees
// it. Several factories on one computer share it: when the tracker refuses
// for now, no reading until it opens again (when it said, or REST_MS);
// while what is left runs low (below LOW_SHARE), the timed readings come
// only every LOW_EVERY_MS (readings asked for still come at once).

import type { Allowance } from "../../../cards/cards.ts";
import { OverLimit } from "../../../refused.ts";
import { clockOf } from "./usage-limit.ts";

export const LOW_EVERY_MS = 30 * 60_000;
const LOW_SHARE = 0.2;
const REST_MS = 15 * 60_000;

export class TrackerLimit {
  private readAt = 0;
  private restUntil: Date | null = null;
  private lowUntil: Date | null = null;

  // No reading at all: the tracker refused for now.
  resting(now: Date): boolean {
    return this.restUntil !== null && this.restUntil > now;
  }

  // A timed reading waits: little is left and the last one is recent.
  waits(now: Date): boolean {
    return this.low(now) && now.getTime() - this.readAt < LOW_EVERY_MS;
  }

  // A reading came through, and what the tracker still allows after it.
  read(now: Date, allowance: Allowance | null): void {
    this.readAt = now.getTime();
    this.restUntil = null;
    this.lowUntil =
      allowance && allowance.of > 0 && allowance.left / allowance.of < LOW_SHARE
        ? allowance.resets
        : null;
  }

  // When the tracker refused for now: the words that say so, and no
  // reading until then; null for any other failure.
  refused(error: unknown, now: Date): string | null {
    if (!(error instanceof OverLimit)) return null;
    const until =
      error.until && error.until > now
        ? error.until
        : new Date(now.getTime() + REST_MS);
    this.restUntil = until;
    return `GitHub's hourly limit for this account is used up (factories on this computer share it): the board is read again after ${clockOf(until)}.`;
  }

  // What the board says while little is left; null otherwise.
  words(now: Date): string | null {
    if (!this.lowUntil || !this.low(now)) return null;
    return `Little is left of what GitHub lets this account ask in the hour: until ${clockOf(this.lowUntil)} the board is read every ${String(LOW_EVERY_MS / 60_000)} minutes, and at once when something happens.`;
  }

  private low(now: Date): boolean {
    return this.lowUntil !== null && this.lowUntil > now;
  }
}
