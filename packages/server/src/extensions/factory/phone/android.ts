// The Android emulator: the computer's first virtual phone, started
// read-only (what one card left is gone for the next, and the owner's phone
// is never changed), its only way out the copy's own ports, with the app
// opened in Expo Go.

import { spawn, type ChildProcess } from "node:child_process";

import { stopTree } from "@software-factory/launcher";

import { androidPrograms, type Computer } from "./computer.ts";
import {
  type App,
  appAddress,
  command,
  type Command,
  type Device,
  pause,
  PhoneProblem,
} from "./device.ts";
import { openOutDoor } from "./door.ts";

const CONSOLE_PORT = 5580;
const SERIAL = `emulator-${String(CONSOLE_PORT)}`;
const BOOT_MS = 4 * 60_000;
const MENU_MS = 45_000;
const EXPO_GO = "host.exp.exponent";

export type Android = {
  computer: Computer;
  run: Command;
  spawn: typeof spawn;
  pollMs: number;
  menuMs: number;
};

const real = (computer: Computer): Android => ({
  computer,
  run: command,
  spawn,
  pollMs: 1_000,
  menuMs: MENU_MS,
});

export async function startAndroid(
  computer: Computer,
  app: App,
  window: boolean,
  using: Partial<Android> = {},
): Promise<Device> {
  const on = { ...real(computer), ...using };
  const { adb, emulator } = androidPrograms(on.computer);
  const phone = (args: string[], limit?: number) =>
    on.run(adb, ["-s", SERIAL, ...args], limit);
  // Only the daemon this start woke is put to sleep again.
  const woke = (await on.run(adb, ["start-server"])).output.includes(
    "daemon started",
  );
  // What a Kobble that was killed left running on this port.
  await phone(["emu", "kill"], 15_000);
  const avd = (await on.run(emulator, ["-list-avds"])).output
    .split("\n")
    .map((line) => line.trim())
    .find((line) => /^[\w.-]+$/.test(line));
  if (!avd) throw new PhoneProblem("other", "There is no virtual phone.");
  const door = await openOutDoor(new Set(app.ports));
  const running = emulatorOf(on, emulator, avd, door.port, window);
  let over = false;
  const close = async () => {
    if (over) return;
    over = true;
    await phone(["emu", "kill"], 15_000);
    await running.stop();
    door.close();
    if (woke) await on.run(adb, ["kill-server"], 15_000);
  };
  const device: Device = {
    platform: "android",
    id: avd,
    open: () => openApp(on, phone, app),
    onClosed: (then) => {
      void running.closed.then(then);
    },
    close,
  };
  try {
    await booted(on, phone, running);
    const go = await phone(["shell", "pm", "list", "packages", EXPO_GO]);
    if (!go.output.includes(`package:${EXPO_GO}`))
      throw new PhoneProblem("expo-go", "Expo Go is not installed on it.");
    await device.open();
    return device;
  } catch (error) {
    await close();
    throw error;
  }
}

type Phone = (args: string[], limit?: number) => ReturnType<Command>;

type Running = {
  closed: Promise<void>;
  ended: () => boolean;
  // What it said last, for why it did not start.
  said: () => string;
  // Waits for it to end, and ends it with all it started when it does not.
  stop: () => Promise<void>;
};

function emulatorOf(
  on: Android,
  emulator: string,
  avd: string,
  door: number,
  window: boolean,
): Running {
  const child = on.spawn(
    emulator,
    [
      ...["-avd", avd, "-read-only", "-port", String(CONSOLE_PORT)],
      ...["-no-snapshot-save", "-no-boot-anim", "-no-audio"],
      ...["-http-proxy", `http://127.0.0.1:${String(door)}`],
      ...(window ? [] : ["-no-window"]),
    ],
    { stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
  );
  let over = false;
  const closed = new Promise<void>((done) => {
    const end = () => {
      over = true;
      done();
    };
    child.once("exit", end);
    child.once("error", end);
  });
  const kill = () => {
    if (child.pid !== undefined) stopTree(child.pid);
  };
  process.once("exit", kill);
  return {
    closed,
    ended: () => over,
    said: tailOf(child),
    stop: async () => {
      process.removeListener("exit", kill);
      const gone = await Promise.race([
        closed.then(() => true),
        pause(30_000).then(() => false),
      ]);
      if (!gone) kill();
    },
  };
}

function tailOf(child: ChildProcess): () => string {
  let text = "";
  for (const stream of [child.stdout, child.stderr])
    stream?.on("data", (chunk: Buffer) => {
      text = (text + chunk.toString()).slice(-600);
    });
  return () => text.trim();
}

async function booted(
  on: Android,
  phone: Phone,
  running: Running,
): Promise<void> {
  const until = Date.now() + BOOT_MS;
  while (Date.now() < until && !running.ended()) {
    const ready = await phone(
      ["shell", "getprop", "sys.boot_completed"],
      30_000,
    );
    if (ready.output.trim() === "1") return;
    await pause(on.pollMs);
  }
  throw new PhoneProblem(
    "no-boot",
    running.said() || "It did not finish starting.",
  );
}

// Expo Go, closed and opened on the app, over the ports of the copy; its
// developer menu, which a fresh phone shows, is shut.
async function openApp(on: Android, phone: Phone, app: App): Promise<void> {
  for (const port of app.ports) {
    const both = `tcp:${String(port)}`;
    await phone(["reverse", both, both]);
  }
  await phone(["shell", "am", "force-stop", EXPO_GO]);
  const opened = await phone([
    ...["shell", "am", "start", "-a", "android.intent.action.VIEW"],
    ...["-d", appAddress(app), EXPO_GO],
  ]);
  if (!opened.ok || opened.output.includes("Error:"))
    throw new PhoneProblem("other", opened.output.trim().slice(-300));
  await shutMenu(on, phone);
}

const CONTINUE = /text="Continue"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/;

async function shutMenu(on: Android, phone: Phone): Promise<void> {
  const until = Date.now() + on.menuMs;
  while (Date.now() < until) {
    await phone(["shell", "uiautomator", "dump", "/sdcard/ui.xml"]);
    const screen = await phone(["shell", "cat", "/sdcard/ui.xml"]);
    const found = CONTINUE.exec(screen.output);
    if (found) {
      const [left = 0, top = 0, right = 0, bottom = 0] = found
        .slice(1)
        .map(Number);
      const at = [(left + right) / 2, (top + bottom) / 2].map((n) =>
        String(Math.round(n)),
      );
      await phone(["shell", "input", "tap", ...at]);
      await pause(on.pollMs);
      await phone(["shell", "input", "keyevent", "4"]);
      return;
    }
    await pause(on.pollMs);
  }
}
