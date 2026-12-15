// The status this factory's builder keeps on each card it builds (the
// comment of build-status.ts): written when the step changes and again every
// SIGN_EVERY_MS while the job works, as a sign of life the other computers
// read. One comment per card, edited in place (Cards.keepComment). A write
// that fails never stops a build: the next one tries again. A factory that
// loses the claim on a card takes its status away again (drop).

import type { Cards } from "../../../cards/cards.ts";
import {
  type BuildStatus,
  SIGN_EVERY_MS,
  readStatus,
  statusComment,
} from "./build-status.ts";
import type { LocalStep } from "./build-sign.ts";

type Live = {
  step: string | null;
  session: { n: number; of: number } | null;
  since: string;
  // Something was written for this job: signs of life carry on from it.
  written: boolean;
  timer: NodeJS.Timeout | null;
  // Writes go one after the other, so the last one stays the last.
  writing: Promise<void>;
};

export type KeeperTools = {
  cards: Pick<Cards, "keepComment" | "deleteComment">;
  // This factory's name (claim.ts); without one nothing is written.
  builder: string | undefined;
  computer: () => string;
  now: () => Date;
  onProblem?: (line: string) => void;
  everyMs?: number;
};

export class StatusKeeper {
  private readonly tools: KeeperTools;
  private readonly live = new Map<number, Live>();

  constructor(tools: KeeperTools) {
    this.tools = tools;
  }

  // A job starts on the card.
  begin(number: number): void {
    this.end(number);
    this.live.set(number, {
      step: null,
      session: null,
      since: this.tools.now().toISOString(),
      written: false,
      timer: null,
      writing: Promise.resolve(),
    });
  }

  // The job goes on to a step: written at once.
  step(number: number, name: string): void {
    const live = this.live.get(number);
    if (!live) return;
    live.step = name;
    live.session = null;
    live.since = this.tools.now().toISOString();
    this.write(number, live);
  }

  // A long step goes on in its next session.
  session(number: number, n: number, of: number): void {
    const live = this.live.get(number);
    if (!live) return;
    live.session = { n, of };
    this.write(number, live);
  }

  // The job ends (finished, paused, stopped): no more signs of life.
  end(number: number): void {
    const live = this.live.get(number);
    if (live?.timer) clearInterval(live.timer);
    this.live.delete(number);
  }

  // The job leaves the card to another factory: its status is taken away
  // once the writes in flight have gone through, so none lands after. A
  // failed deletion is thrown, for the caller to note.
  async drop(number: number): Promise<void> {
    const live = this.live.get(number);
    this.end(number);
    const { builder, cards } = this.tools;
    if (!live?.written || !builder || !cards.deleteComment) return;
    await live.writing;
    await cards.deleteComment(
      number,
      (body) => readStatus(body)?.builder === builder,
    );
  }

  // What the job on the card is doing, for the card's sign on this computer.
  localOf(number: number): LocalStep | null {
    const live = this.live.get(number);
    return live
      ? { step: live.step, session: live.session, since: live.since }
      : null;
  }

  // A sign of life now (every SIGN_EVERY_MS by itself).
  beat(number: number): void {
    const live = this.live.get(number);
    if (live?.written) this.write(number, live);
  }

  // The writes made so far have gone through (tests wait for them).
  async settled(): Promise<void> {
    await Promise.all([...this.live.values()].map((live) => live.writing));
  }

  private write(number: number, live: Live): void {
    const { builder, cards } = this.tools;
    if (!builder || !cards.keepComment) return;
    const at = this.tools.now().toISOString();
    const status: BuildStatus = {
      builder,
      computer: this.tools.computer(),
      step: live.step,
      session: live.session,
      since: live.since,
      last: at,
    };
    live.written = true;
    this.beating(number, live);
    live.writing = live.writing
      .then(() =>
        cards.keepComment?.(
          number,
          statusComment(status),
          (body) => readStatus(body)?.builder === builder,
        ),
      )
      .catch((error: unknown) => {
        this.tools.onProblem?.(
          `Could not keep the status on card #${String(number)}: ${String(error)}`,
        );
      });
  }

  // The signs of life start with the first write.
  private beating(number: number, live: Live): void {
    if (live.timer) return;
    live.timer = setInterval(() => {
      this.beat(number);
    }, this.tools.everyMs ?? SIGN_EVERY_MS);
    live.timer.unref();
  }
}
