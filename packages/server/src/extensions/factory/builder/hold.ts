// The hold on new jobs while a new Kobble waits for the jobs under way to
// end (served.ts): the reason in words, and which cards would start but
// wait for it, as the board was last read, so the Factory page can say what
// the factory waits for and show it on those cards. Gone when the factory
// starts again, or lets go.

import type { BuilderView } from "../../../api.ts";
import type { Job } from "./decide.ts";

// What the builder's view says of the hold (api.ts).
type HoldView = NonNullable<BuilderView["hold"]>;

export class Hold {
  private why: string | null = null;
  private back: number[] = [];

  // Why no new job starts, in words; none: jobs start.
  get words(): string | null {
    return this.why;
  }

  set(why: string | null): void {
    this.why = why;
    if (why === null) this.back = [];
  }

  // The jobs the rules would start now but for the hold, in the order they
  // start after it, except those `skipped`; true when that changed.
  note(jobs: Job[], skipped: (job: Job) => boolean): boolean {
    const before = this.back.join();
    this.back =
      this.why === null
        ? []
        : jobs.filter((job) => !skipped(job)).map((job) => job.number);
    return this.back.join() !== before;
  }

  keeps(number: number): boolean {
    return this.why !== null && this.back.includes(number);
  }

  // What it waits for (the jobs under way) and what starts after it.
  view(running: Iterable<number>): HoldView | null {
    if (this.why === null) return null;
    return {
      waitsFor: [...running].sort((a, b) => a - b),
      next: this.back,
    };
  }
}
