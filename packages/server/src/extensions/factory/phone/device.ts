// A started simulator, and how a start says it did not work.

import { execFile } from "node:child_process";

import type { Platform } from "./computer.ts";
import type { Why } from "./verdict.ts";

export type App = {
  // The port the copy's phone app is served on.
  port: number;
  // Every port of the copy's products: what the app may reach.
  ports: number[];
  // A page of the app, as the check or Try it named it.
  path?: string;
};

export type Device = {
  platform: Platform;
  // The name the control of the phone knows it by.
  id: string;
  // The app, opened anew: what was in it before is gone.
  open: () => Promise<void>;
  // Calls back when it closed by itself (a person shut its window).
  onClosed: (then: () => void) => void;
  close: () => Promise<void>;
};

export type Start = (app: App, window: boolean) => Promise<Device>;

export class PhoneProblem extends Error {
  readonly why: Why;

  constructor(why: Why, detail: string) {
    super(detail);
    this.why = why;
  }
}

export type Ran = { ok: boolean; output: string };

// Every command with a time limit: adb's background service can get stuck.
export type Command = (
  file: string,
  args: string[],
  limitMs?: number,
) => Promise<Ran>;

export const command: Command = (file, args, limitMs = 60_000) =>
  new Promise((done) => {
    execFile(
      file,
      args,
      { timeout: limitMs, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
      (error, stdout, stderr) => {
        done({ ok: !error, output: `${stdout}${stderr}` });
      },
    );
  });

// Where Expo Go opens the app: the copy's own server, on this computer.
export const appAddress = ({ port, path }: App): string =>
  `exp://127.0.0.1:${String(port)}${path && path !== "/" ? `/--${path}` : ""}`;

export const pause = (ms: number) =>
  new Promise<void>((done) => setTimeout(done, ms));
