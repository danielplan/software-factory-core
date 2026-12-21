// A running prototype's address watched: its card shows the version live in
// a frame, so an address that stops answering (the program behind it ended,
// or was started again on another port while Doodle worked) would leave the
// frame grey for good. Each running version is asked for its page every few
// seconds; one that does not answer twice in a row is taken to where its
// copy serves now (kept-run.ts), or else started again.

import { runningFrom } from "./adopt.ts";
import { servesPage } from "./mode-process.ts";
import type { PrototypeMode, VersionRun } from "./mode.ts";

const EVERY_MS = 5000;
// Misses in a row before it acts: one slow answer is not a dead address.
const MISSES = 2;

export class AddressWatch {
  private readonly mode: Pick<
    PrototypeMode,
    "view" | "set" | "start" | "copyOf"
  >;
  private readonly answers: (url: string) => Promise<boolean>;
  private readonly misses = new Map<string, number>();
  private timer: NodeJS.Timeout | null = null;

  constructor(
    mode: AddressWatch["mode"],
    answers: (url: string) => Promise<boolean> = servesPage,
  ) {
    this.mode = mode;
    this.answers = answers;
  }

  begin(): void {
    this.timer ??= setInterval(() => {
      void this.look();
    }, EVERY_MS);
    this.timer.unref();
  }

  end(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // One round over the running versions.
  async look(): Promise<void> {
    const running = this.mode
      .view()
      .filter((run) => run.state === "running" && run.url);
    await Promise.all(running.map((run) => this.check(run)));
  }

  private async check(run: VersionRun): Promise<void> {
    const key = `${run.idea}/${run.version}`;
    const url = run.url ?? "";
    if (await this.answers(url)) {
      this.misses.delete(key);
      return;
    }
    const missed = (this.misses.get(key) ?? 0) + 1;
    this.misses.set(key, missed);
    if (missed < MISSES) return;
    this.misses.delete(key);
    const folder = this.mode.copyOf(run.idea, run.version).folder;
    const now = await runningFrom(folder).catch(() => null);
    if (now && now !== url) {
      this.mode.set(run.idea, run.version, { url: now });
      return;
    }
    // Nothing of it answers: it shows as stopped, and starts again.
    this.mode.set(run.idea, run.version, {
      state: "stopped",
      url: null,
      phone: null,
    });
    await this.mode.start(run.idea, run.version).catch(() => undefined);
  }
}
