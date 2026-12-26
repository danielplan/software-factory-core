// Every card's frame runs in one process of the browser, apart from the page,
// so one whose script never ends silences all of them. Then all are taken
// away (which ends that process) and each is run alone for a moment: the one
// that stays silent is at fault and is stopped, the others run again. One
// that only loops when tapped answers on its own: it is the one with the
// focus.

export type Suspect = {
  // Takes its frame away (true) or puts it back (false).
  hold: (held: boolean) => void;
  // Whether its frame has been heard of lately.
  alive: () => boolean;
  focused: () => boolean;
  // It is at fault.
  stop: () => void;
};

// How long a frame runs alone before it is judged, and how long the page
// waits once all are taken away.
const ALONE_MS = 1500;
const GAP_MS = 300;

type Later = (run: () => void, ms: number) => void;

export class SketchSuspects {
  private readonly all = new Set<Suspect>();
  private finding = false;
  private readonly later: Later;

  constructor(
    later: Later = (run, ms) => {
      setTimeout(run, ms);
    },
  ) {
    this.later = later;
  }

  // Joins while its frame is on the page; the way to leave.
  join(one: Suspect): () => void {
    this.all.add(one);
    return () => {
      this.all.delete(one);
    };
  }

  // A frame went silent (while finding, the others do too).
  silent(): void {
    if (this.finding) return;
    const [first, ...others] = this.all;
    if (!first) return;
    if (others.length === 0) {
      first.stop();
      return;
    }
    this.finding = true;
    const tapped = [first, ...others].find((one) => one.focused());
    for (const one of this.all) one.hold(true);
    this.later(() => {
      this.try([...this.all], false, tapped);
    }, GAP_MS);
  }

  // Each alone in turn; `found`: one was at fault already.
  private try(
    waiting: Suspect[],
    found: boolean,
    tapped: Suspect | undefined,
  ): void {
    const [one, ...rest] = waiting;
    if (!one) {
      // None failed on loading: the one tapped looped when it was.
      if (!found && tapped && this.all.has(tapped)) tapped.stop();
      for (const each of this.all) each.hold(false);
      this.finding = false;
      return;
    }
    one.hold(false);
    this.later(() => {
      const fault = !one.alive();
      if (fault) one.stop();
      else one.hold(true);
      this.later(
        () => {
          this.try(rest, found || fault, tapped);
        },
        fault ? GAP_MS : 0,
      );
    }, ALONE_MS);
  }
}

export const sketchSuspects = new SketchSuspects();
