import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { realpathSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";

import {
  askedAgain,
  type Computer,
  fileOf,
  holderIn,
  installed,
  isOwn,
  isOwnBrowser,
  runningFileIn,
  sameView,
} from "../src/app/own-browser.ts";
import { holderInNetstat, programsIn } from "../src/app/own-browser-windows.ts";

// The owner's own browser presses without being let in; what an agent runs
// does not, whatever it says of itself.

const KOBBLE = 50;
const HOME = "/Users/sam";
const LOCAL = "C:\\Users\\sam\\AppData\\Local";
const PROGRAMS = "C:\\Program Files";

const computer = (
  platform: string,
  webApps: string[] | null = null,
): Computer => ({
  platform,
  home: HOME,
  webApps,
  programFiles: [PROGRAMS, `${PROGRAMS} (x86)`],
  localAppData: LOCAL,
});

const macApp = (name: string, folder = "/Applications") =>
  `${folder}/${name}.app/Contents/MacOS/${name}`;
const NAMES = ["Google Chrome", "Microsoft Edge", "Firefox", "Brave Browser"];

const USUAL = {
  darwin: NAMES.map((name) => macApp(name)),
  linux: [
    "/opt/google/chrome/chrome",
    "/opt/microsoft/msedge/msedge",
    "/usr/lib64/firefox/firefox",
    "/opt/brave.com/brave/brave",
  ],
  win32: [
    `${PROGRAMS}\\Google\\Chrome\\Application\\chrome.exe`,
    `${PROGRAMS} (x86)\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${PROGRAMS}\\Mozilla Firefox\\firefox.exe`,
    `${PROGRAMS}\\BraveSoftware\\Brave-Browser\\Application\\brave.exe`,
  ],
};

test("Edge, Chrome, Firefox and Brave count where each system installs them", () => {
  for (const [platform, paths] of Object.entries(USUAL))
    for (const path of paths) {
      // With the system's own list of browsers, and without one.
      const listed = paths.map((one) => one.split("/Contents/")[0] ?? "");
      for (const webApps of [null, listed])
        assert.deepEqual(
          installed(path, computer(platform, webApps)),
          { check: null },
          path,
        );
    }
});

test("on a Mac the system says which apps are browsers", () => {
  const known = computer("darwin", ["/Applications/Fresh.app"]);
  assert.ok(installed(macApp("Fresh"), known));
  assert.equal(installed(macApp("Firefox"), known), null);
  // The browser agents test with is on the system's list too.
  const cache = `${HOME}/Library/Caches/ms-playwright/chromium-1/chrome-mac`;
  const test = computer("darwin", [`${cache}/Chromium.app`]);
  assert.equal(installed(macApp("Chromium", cache), test), null);
});

test("in the owner's own Applications folder the maker's signature counts too", () => {
  const app = `${HOME}/Applications/Firefox.app`;
  const path = macApp("Firefox", `${HOME}/Applications`);
  assert.deepEqual(installed(path, computer("darwin")), { check: app });
});

test("Safari and the browser inside another app ask through the system", () => {
  const webkit =
    "/System/Library/Frameworks/WebKit.framework/Versions/A/XPCServices/com.apple.WebKit.Networking.xpc/Contents/MacOS/com.apple.WebKit.Networking";
  assert.ok(installed(webkit, computer("darwin", [])));
});

test("on Windows a browser in the user's own folder needs a signature", () => {
  for (const path of [
    `${LOCAL}\\Google\\Chrome\\Application\\chrome.exe`,
    `${LOCAL}\\BraveSoftware\\Brave-Browser\\Application\\brave.exe`,
    `${LOCAL}\\Mozilla Firefox\\firefox.exe`,
  ])
    assert.deepEqual(installed(path, computer("win32")), { check: path });
});

test("any other program is not, also with a browser's name", () => {
  const others = {
    darwin: [
      "/usr/bin/curl",
      "/opt/homebrew/bin/node",
      `${HOME}/copy/Firefox.app/Contents/MacOS/firefox`,
      `/System/Volumes/Data${HOME}/copy/Firefox.app/Contents/MacOS/firefox`,
      `/Applications/../${HOME}/Firefox.app/Contents/MacOS/firefox`,
      "/Applications/Other.app/Contents/MacOS/chrome",
      "",
    ],
    linux: [
      "/usr/bin/curl",
      "/home/sam/copy/chrome",
      "/home/sam/.cache/ms-playwright/chromium-1/chrome-linux/chrome",
      "/snap/firefox/1/usr/lib/firefox/firefox",
      "",
    ],
    win32: [
      "C:\\Windows\\System32\\curl.exe",
      `${PROGRAMS}\\nodejs\\node.exe`,
      `${LOCAL}\\ms-playwright\\chromium-1\\chrome-win\\chrome.exe`,
      `${LOCAL}\\Temp\\chrome.exe`,
      "D:\\Program Files\\Mozilla Firefox\\firefox.exe",
      "",
    ],
  };
  for (const [platform, paths] of Object.entries(others))
    for (const path of paths)
      assert.equal(installed(path, computer(platform)), null, path);
});

const CHROME = "/opt/google/chrome/chrome";
const LINUX = computer("linux");

// The browser, its network helper (30), and Kobble with an agent (60).
const running = (browser: string, parent = 1, helper = "--type=utility") => [
  { pid: 1, parent: 0, command: "/sbin/init" },
  { pid: 20, parent, command: browser },
  { pid: 30, parent: 20, command: `${CHROME} ${helper}` },
  { pid: KOBBLE, parent: 1, command: "node software-factory" },
  { pid: 60, parent: KOBBLE, command: "claude -p" },
];

test("an installed browser the owner opened is their own", () => {
  assert.ok(isOwn(30, CHROME, running(CHROME), KOBBLE, LINUX));
  const profile = `${CHROME} --profile-directory=Work`;
  assert.ok(isOwn(30, CHROME, running(profile), KOBBLE, LINUX));
  // One that ended meanwhile is not known.
  assert.equal(isOwn(99, CHROME, running(CHROME), KOBBLE, LINUX), null);
});

test("a browser an agent started, or one that is steered, is not", () => {
  assert.equal(isOwn(30, CHROME, running(CHROME, 60), KOBBLE, LINUX), null);
  for (const flag of [
    "--headless=new",
    "--remote-debugging-port=9222",
    "--user-data-dir=/home/me/x",
    '"--headless"',
  ])
    for (const [path, on] of [
      [CHROME, LINUX],
      [USUAL.win32[0] ?? "", computer("win32")],
    ] as const)
      assert.equal(
        isOwn(30, path, running(`${CHROME} ${flag}`), KOBBLE, on),
        null,
        flag,
      );
});

test("on Windows a browser's own helper is told its profile anyway", () => {
  const helper = '--type=utility --user-data-dir="C:\\Users\\sam\\x"';
  const all = running("chrome.exe", 1, helper);
  const path = USUAL.win32[0] ?? "";
  assert.ok(isOwn(30, path, all, KOBBLE, computer("win32")));
});

test("Windows says which program holds a connection, in any language", () => {
  const said = [
    "  TCP    127.0.0.1:4330     127.0.0.1:56731    HERGESTELLT     50",
    "  TCP    127.0.0.1:56731    127.0.0.1:4330     HERGESTELLT     30",
    "  TCP    [::1]:56732        [::1]:4330         ESTABLISHED     31",
  ].join("\r\n");
  assert.equal(holderInNetstat(said, 56_731), 30);
  assert.equal(holderInNetstat(said, 56_732), 31);
  assert.equal(holderInNetstat(said, 1), null);
  const one =
    '{"ProcessId":30,"ParentProcessId":4,"ExecutablePath":null,"CommandLine":null}';
  assert.deepEqual(programsIn(one), [
    { pid: 30, parent: 4, command: "", file: "" },
  ]);
  assert.deepEqual(programsIn("Access denied"), []);
});

// Windows names the file with every program it lists.
test(
  "the file that runs counts, not the name a program was started under",
  { skip: process.platform === "win32" },
  async () => {
    const child = spawn(process.execPath, ["-e", "setInterval(Date, 1000)"], {
      argv0: macApp("Google Chrome"),
      stdio: "ignore",
    });
    try {
      await once(child, "spawn");
      assert.ok(child.pid);
      assert.equal(await fileOf(child.pid), realpathSync(process.execPath));
    } finally {
      child.kill();
    }
  },
);

test("of the files a Mac lists for a program, the first is the program", () => {
  const said = "p30\nftxt\nn/usr/local/bin/node\nftxt\nn/usr/lib/dyld\n";
  assert.equal(runningFileIn(said), "/usr/local/bin/node");
  assert.equal(runningFileIn(""), "");
});

test("a look that could not tell is tried again, a yes or a no is not", async () => {
  const looks = async (...answers: (boolean | null)[]) => {
    let asked = 0;
    const said = await askedAgain(
      () => Promise.resolve(answers[asked++] ?? null),
      { pause: 0 },
    );
    return { said, asked };
  };
  assert.deepEqual(await looks(null, true), { said: true, asked: 2 });
  assert.deepEqual(await looks(false, true), { said: false, asked: 1 });
  assert.deepEqual(await looks(), { said: false, asked: 3 });
});

test("the end that connects is asked about, not Kobble's own", () => {
  const said =
    "p50\nn127.0.0.1:4330->127.0.0.1:56731\np30\nn127.0.0.1:56731->127.0.0.1:4330\n";
  assert.equal(holderIn(said, 56_731), 30);
  assert.equal(holderIn(said, 1), null);
});

test("a program that asks is really looked up, and refused", async () => {
  let port: number | undefined;
  const server = createServer((incoming, response) => {
    port = incoming.socket.remotePort;
    void isOwnBrowser(port).then((own) => response.end(String(own)));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const at = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  assert.equal(await (await fetch(at)).text(), "false");
  assert.ok(port);
  server.close();
  server.closeAllConnections();
  assert.equal(await isOwnBrowser(undefined), false);
});

test("on Linux a browser from an agent's closed shell is not the owner's, also detached", () => {
  const known = new Map([
    [process.pid, "mnt:[1]"],
    [7, "mnt:[1]"],
    [8, "mnt:[2]"],
  ]);
  const views = (pid: number) => known.get(pid) ?? "";
  assert.equal(sameView(7, views, "linux"), true);
  assert.equal(sameView(8, views, "linux"), false);
  // Its view cannot be read, or not even Kobble's own.
  assert.equal(sameView(9, views, "linux"), false);
  assert.equal(
    sameView(7, () => "", "linux"),
    false,
  );
});
