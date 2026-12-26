import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { request } from "node:http";
import { test } from "node:test";

import { freePort } from "../../../scripts/test-ports.ts";
import { startAndroid } from "../src/extensions/factory/phone/android.ts";
import type { Ran } from "../src/extensions/factory/phone/device.ts";
import { openOutDoor } from "../src/extensions/factory/phone/door.ts";
import { iphoneOf } from "../src/extensions/factory/phone/ios.ts";
import { macAvailable } from "../src/extensions/factory/phone/memory.ts";
import { computerWith } from "./phone-fixtures.ts";

// The emulator: read-only, closed to the outside, shut after a failure (#996).

const MENU = 'text="Continue" resource-id="" bounds="[0,10][100,30]"';

// What adb and the emulator answer, by a word of what was asked.
const answers = (expoGo: boolean): [string, string][] => [
  ["start-server", "* daemon started successfully"],
  ["-list-avds", "INFO | something\nPhone_1\n"],
  ["getprop", "1\n"],
  ["pm list", expoGo ? "package:host.exp.exponent" : ""],
  ["cat /sdcard", MENU],
];

// adb and the emulator, made up: what was asked, and the answers.
function madeUp(expoGo: boolean) {
  const asked: string[] = [];
  const spawned: string[][] = [];
  const known = answers(expoGo);
  const run = (_file: string, args: string[]): Promise<Ran> => {
    const said = args.join(" ");
    asked.push(said);
    const output = known.find(([word]) => said.includes(word))?.[1] ?? "";
    return Promise.resolve({ ok: true, output });
  };
  // A program that lives until it is killed, as the emulator does.
  const emulator = ((_file: string, args: string[]) => {
    spawned.push(args);
    return spawn(process.execPath, ["-e", "setTimeout(() => {}, 300)"]);
  }) as unknown as typeof spawn;
  return { asked, spawned, using: { run, spawn: emulator, pollMs: 1 } };
}

test("opens the app at the copy's ports, read-only and closed outside", async () => {
  const made = madeUp(true);
  const device = await startAndroid(
    computerWith("linux"),
    { port: 4100, ports: [4100, 4101], path: "/notes" },
    false,
    made.using,
  );
  const [args = []] = made.spawned;
  assert.ok(args.includes("-read-only") && args.includes("-no-window"));
  assert.match(args[args.indexOf("-http-proxy") + 1] ?? "", /^http:\/\/127/);
  const said = made.asked.join("\n");
  assert.match(said, /reverse tcp:4101 tcp:4101/);
  assert.match(said, /exp:\/\/127\.0\.0\.1:4100\/--\/notes/);
  // Its developer menu is shut: Continue, then back.
  assert.match(said, /input tap 50 20[\s\S]*keyevent 4/);
  assert.equal(device.id, "Phone_1");
  await device.close();
  assert.match(made.asked.join("\n"), /kill-server/);
});

test("without Expo Go it says so and shuts the phone again", async () => {
  const made = madeUp(false);
  await assert.rejects(
    startAndroid(
      computerWith("linux"),
      { port: 4100, ports: [4100] },
      false,
      made.using,
    ),
    { why: "expo-go" },
  );
  assert.ok(made.asked.filter((one) => one.endsWith("emu kill")).length > 1);
});

const through = (door: number, url: string) =>
  new Promise<number>((done, fail) => {
    request({ host: "127.0.0.1", port: door, path: url }, (answer) => {
      answer.resume();
      done(answer.statusCode ?? 0);
    })
      .once("error", fail)
      .end();
  });

test("the simulator's way out leads to the copy's ports only", async () => {
  const port = await freePort();
  const door = await openOutDoor(new Set([port]));
  assert.equal(await through(door.port, "http://example.com/"), 403);
  assert.equal(await through(door.port, "http://127.0.0.1:1/"), 403);
  door.close();
});

test("takes the newest iOS's iPhone", () => {
  const phone = (name: string, state = "Shutdown") => ({
    name,
    state,
    udid: name,
  });
  const found = iphoneOf(
    JSON.stringify({
      devices: {
        "com.apple.CoreSimulator.SimRuntime.iOS-9-0": [phone("iPhone old")],
        "com.apple.CoreSimulator.SimRuntime.iOS-26-1": [
          phone("iPad"),
          phone("iPhone on", "Booted"),
          phone("iPhone new"),
        ],
      },
    }),
  );
  assert.equal(found?.udid, "iPhone new");
  assert.equal(iphoneOf("not a list"), null);
});

test("counts what macOS gives back as free memory", () => {
  const stat =
    "Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free: 10.\nPages inactive: 20.\nPages speculative: 2.\n";
  assert.equal(macAvailable(stat), 32 * 16384);
});
