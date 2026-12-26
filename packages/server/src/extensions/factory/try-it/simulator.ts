// "Open on the simulator" in Try it: the card's version in a phone on this
// computer's screen. A person goes before any agent; it closes with the copy.

import { Refused } from "../../../refused.ts";
import type { Platform } from "../phone/computer.ts";
import { type App, PhoneProblem } from "../phone/device.ts";
import type { Phones, Session } from "../phone/phones.ts";
import type { Why } from "../phone/verdict.ts";

export type SimulatorView = {
  // The kinds this computer can have, and those a person can open now.
  platforms: Platform[];
  ready: Platform[];
  state: "idle" | "waiting" | "starting" | "open" | "failed";
  why: Why | "memory" | null;
  detail: string | null;
};

type State = Pick<SimulatorView, "state" | "why" | "detail">;

const IDLE: State = { state: "idle", why: null, detail: null };

export class OnSimulator {
  private now: State = IDLE;
  private session: Session | null = null;
  private closed = false;
  private working: Promise<void> | null = null;

  private readonly asked: { phones: Phones; app: App; changed: () => void };

  constructor(asked: OnSimulator["asked"]) {
    this.asked = asked;
  }

  view(): SimulatorView {
    const { platforms } = this.asked.phones.status();
    const open = this.now.state === "open" && this.session?.alive() === false;
    return {
      platforms: platforms.map((one) => one.platform),
      // Never tried yet counts: trying is how it is found out.
      ready: platforms
        .filter((one) => one.missing.length === 0)
        .map((one) => one.platform),
      ...(open ? IDLE : this.now),
    };
  }

  start(platform: Platform): void {
    if (!this.view().ready.includes(platform))
      throw new Refused("That simulator is not set up on this computer.");
    if (this.working || (this.now.state === "open" && this.session?.alive()))
      return;
    if (!this.asked.phones.hasRoom(platform)) {
      this.say({ state: "failed", why: "memory", detail: null });
      return;
    }
    this.say({ ...IDLE, state: "starting" });
    this.working = this.go(platform).finally(() => {
      this.working = null;
    });
  }

  async close(): Promise<void> {
    this.closed = true;
    await this.working;
    await this.session?.close();
  }

  private say(state: State): void {
    this.now = state;
    this.asked.changed();
  }

  private async go(platform: Platform): Promise<void> {
    try {
      this.session = await this.asked.phones.open({
        platform,
        app: this.asked.app,
        person: true,
        window: true,
        onWait: () => {
          this.say({ ...IDLE, state: "waiting" });
        },
        onStart: () => {
          this.say({ ...IDLE, state: "starting" });
        },
        cancelled: () => this.closed,
      });
      // Stopped while it started: nothing keeps running.
      if (this.closed) await this.session?.close();
      else this.say({ ...IDLE, state: "open" });
    } catch (error) {
      this.say({
        state: "failed",
        why: error instanceof PhoneProblem ? error.why : "other",
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
