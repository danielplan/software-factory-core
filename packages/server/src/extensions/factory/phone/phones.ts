// The simulators of this computer: what is there, whether one can be used
// now, and starting one in its turn. What a start said is remembered, so the
// Factory page's warning goes once a simulator really starts.

import { join } from "node:path";

import { kobbleHome } from "@software-factory/core";

import { startAndroid } from "./android.ts";
import {
  type Computer,
  type Missing,
  missingFor,
  type Platform,
  possibleOn,
  thisComputer,
} from "./computer.ts";
import { type App, type Device, PhoneProblem } from "./device.ts";
import { startIos } from "./ios.ts";
import { availableMemory, NEEDED } from "./memory.ts";
import { takeTurn, type Turn } from "./turn.ts";
import { keep, keepVerdict, readKept, type Why } from "./verdict.ts";

export type PlatformState = {
  platform: Platform;
  state: "ready" | "missing" | "broken" | "unchecked" | "checking";
  missing: Missing[];
  why?: Why;
  detail?: string;
};

export type PhoneStatus = {
  platforms: PlatformState[];
  dismissed: boolean;
};

export type Session = {
  device: Device;
  // False once it was closed, or a person took the phone.
  alive: () => boolean;
  close: () => Promise<void>;
};

export type OpenAsked = {
  platform: Platform;
  app: App;
  person: boolean;
  window?: boolean;
  onWait?: () => void;
  // The turn is its own now, and the phone is starting.
  onStart?: () => void;
  cancelled?: () => boolean;
};

export type PhonesOptions = {
  folder?: string;
  computer?: Computer;
  memory?: () => number;
  start?: (platform: Platform, app: App, window: boolean) => Promise<Device>;
  pollMs?: number;
};

export class Phones {
  private readonly folder: string;
  private readonly computer: Computer;
  private readonly options: PhonesOptions;
  private readonly open_ = new Set<Session>();
  private readonly checking = new Set<Platform>();

  constructor(options: PhonesOptions = {}) {
    this.options = options;
    this.folder = options.folder ?? join(kobbleHome(), "phone");
    this.computer = options.computer ?? thisComputer();
  }

  status(): PhoneStatus {
    const kept = readKept(this.folder);
    const platforms = possibleOn(this.computer.platform).map(
      (platform): PlatformState => {
        const missing = missingFor(platform, this.computer);
        if (this.checking.has(platform))
          return { platform, state: "checking", missing };
        if (missing.length > 0) return { platform, state: "missing", missing };
        const verdict = kept[platform];
        if (!verdict) return { platform, state: "unchecked", missing };
        if (verdict.ok) return { platform, state: "ready", missing };
        const { why, detail } = verdict;
        return { platform, state: "broken", missing, why, detail };
      },
    );
    return { platforms, dismissed: kept.dismissed === true };
  }

  // The simulator an agent may be given now; why none, when none may.
  usable(): { platform: Platform } | { why: "setup" | "memory" } {
    const found = this.status().platforms.find(
      (one) => one.missing.length === 0 && one.state !== "broken",
    );
    if (!found) return { why: "setup" };
    return this.hasRoom(found.platform)
      ? { platform: found.platform }
      : { why: "memory" };
  }

  // Whether there is memory enough for it now.
  hasRoom(platform: Platform): boolean {
    return (this.options.memory ?? availableMemory)() >= NEEDED[platform];
  }

  dismiss(): void {
    keep(this.folder, { dismissed: true });
  }

  // The app on a simulator, once its turn comes; null when given up.
  async open(asked: OpenAsked): Promise<Session | null> {
    const { platform, app, person, window = false } = asked;
    const turn = await takeTurn({
      folder: this.folder,
      person,
      ...(asked.onWait ? { onWait: asked.onWait } : {}),
      ...(asked.cancelled ? { cancelled: asked.cancelled } : {}),
      ...(this.options.pollMs ? { pollMs: this.options.pollMs } : {}),
    });
    if (!turn) return null;
    asked.onStart?.();
    let device: Device;
    try {
      device = await this.start(platform, app, window);
    } catch (error) {
      turn.release();
      keepVerdict(this.folder, platform, {
        ok: false,
        why: error instanceof PhoneProblem ? error.why : "other",
        detail: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
    keepVerdict(this.folder, platform, { ok: true });
    return this.session(device, turn);
  }

  // A real start, then closed again: does it work? A person asked, so it
  // goes first when `person`.
  async check(platform: Platform, person = true): Promise<void> {
    if (this.checking.has(platform)) return;
    if (missingFor(platform, this.computer).length > 0) return;
    this.checking.add(platform);
    try {
      const app = { port: 9, ports: [] };
      const session = await this.open({ platform, app, person });
      await session?.close();
    } catch {
      // What went wrong is kept with the verdict.
    } finally {
      this.checking.delete(platform);
    }
  }

  async closeAll(): Promise<void> {
    await Promise.all([...this.open_].map((one) => one.close()));
  }

  private async start(
    platform: Platform,
    app: App,
    window: boolean,
  ): Promise<Device> {
    if (this.options.start) return this.options.start(platform, app, window);
    return platform === "ios"
      ? startIos(app, window)
      : startAndroid(this.computer, app, window);
  }

  private session(device: Device, turn: Turn): Session {
    let over = false;
    const close = async () => {
      if (over) return;
      over = true;
      clearInterval(watch);
      this.open_.delete(session);
      try {
        await device.close();
      } finally {
        turn.release();
      }
    };
    const watch = setInterval(() => {
      if (turn.wanted()) void close();
    }, this.options.pollMs ?? 1_000);
    watch.unref();
    const session: Session = { device, alive: () => !over, close };
    this.open_.add(session);
    device.onClosed(() => void close());
    return session;
  }
}

// Every part of this Kobble shares one.
let shared: Phones | null = null;
export const thisComputersPhones = (): Phones => (shared ??= new Phones());
