// Whether this factory has a card, asked at the two moments that matter:
// before its job writes, copies or builds anything, and before its branch is
// pushed (another computer may have pressed Build here meanwhile).

import type { Owning } from "./jobs-options.ts";

// Another factory has the card: the job ends, and nothing is said on it.
export class TakenOver extends Error {}

// How long a card another factory got first is left alone here: by then the
// board shows it in progress there.
const LEFT_MS = 60_000;

export class Owned {
  private readonly owning: Owning | undefined;
  private readonly now: () => number;
  private readonly lost = new Map<number, number>();

  constructor(owning: Owning | undefined, now = Date.now) {
    this.owning = owning;
    this.now = now;
  }

  async take(number: number, building: boolean): Promise<void> {
    this.unless(number, (await this.owning?.take(number, building)) ?? null);
  }

  async still(number: number): Promise<void> {
    this.unless(number, (await this.owning?.takenBy(number)) ?? null);
  }

  // The cards lost a moment ago: not tried again yet.
  justLost(): number[] {
    return [...this.lost]
      .filter(([, at]) => this.now() - at < LEFT_MS)
      .map(([number]) => number);
  }

  // The job ended: its work is saved. What cannot be saved stays in the
  // card's folder, which then stays too.
  async save(number: number, say: (line: string) => void): Promise<void> {
    await this.owning?.save(number).catch((error: unknown) => {
      say(`Could not save the work so far: ${String(error)}`);
    });
  }

  private unless(number: number, other: string | null): void {
    if (other === null) return;
    this.lost.set(number, this.now());
    throw new TakenOver(
      `Card #${String(number)} is built on ${other}: left to it.`,
    );
  }
}
