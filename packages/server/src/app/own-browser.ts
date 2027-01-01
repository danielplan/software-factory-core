// Whether a request on this computer comes from the owner's own browser, so
// it may press without being let in first (decisions 1268 and 1275). What a
// request says proves nothing, so the computer is asked which program holds
// the other end of its connection: an installed browser, that neither Kobble
// (its agents and what they start) nor a tool started to steer it. When the
// computer says no, or cannot say, the browser is let in by hand.

import { homedir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";

import { holderInProc, linkOf } from "@software-factory/launcher";

import {
  installedOnMac,
  signedOnMac,
  webAppsOnMac,
} from "./own-browser-mac.ts";
import type { MacApps } from "./own-browser-mac.ts";
import {
  holderOnWindows,
  installedOnWindows,
  programsOnWindows,
  signedOnWindows,
  windowsFolders,
  type WindowsFolders,
} from "./own-browser-windows.ts";
import { output } from "./program-output.ts";

export type Program = { pid: number; parent: number; command: string };

// What the rule needs to know of the computer Kobble runs on.
export type Computer = { platform: string } & MacApps & WindowsFolders;

// An installed browser; `check` names a file or app whose maker's signature
// must hold as well.
export type Installed = { check: string | null };

// Where Linux installs browsers: folders an agent's own copy is never in.
// One installed as a Flatpak or a Snap is let in by hand (decision 1275).
const LINUX_PLACES = ["/usr/", "/opt/"];
const LINUX_PROGRAMS =
  /^(brave|chrome|chromium|chromium-browser|firefox|firefox-bin|msedge|opera|vivaldi-bin|zen|zen-bin|WebKitNetworkProcess)$/;

export function installed(path: string, computer: Computer): Installed | null {
  if (computer.platform === "darwin") return installedOnMac(path, computer);
  if (computer.platform === "win32") return installedOnWindows(path, computer);
  const found =
    LINUX_PLACES.some((place) => path.startsWith(place)) &&
    LINUX_PROGRAMS.test(path.split("/").at(-1) ?? "");
  return found ? { check: null } : null;
}

// A browser something else steers, or with a profile made for it.
const DRIVEN =
  /[\s"]--?(headless|remote-debugging|remote-allow|enable-automation|marionette)/;
const PROFILE = /[\s"]--?(user-data-dir|profile[\s=])/;
// A browser's own helper. On Windows it is told the profile its browser uses
// anyway, so only the browser itself says whether one was made for it.
const HELPER = /[\s"](--type=|-contentproc\b)/;

const steered = (command: string, platform: string): boolean =>
  DRIVEN.test(command) ||
  (PROFILE.test(command) && !(platform === "win32" && HELPER.test(command)));

// Decides from what the computer said: `path` is the program's file, `all`
// every program running, `kobble` this one. Null for any other than the
// owner's browser.
export function isOwn(
  pid: number,
  path: string,
  all: readonly Program[],
  kobble: number,
  computer: Computer,
): Installed | null {
  const found = installed(path, computer);
  if (!found) return null;
  const byPid = new Map(all.map((one) => [one.pid, one]));
  const seen = new Set<number>();
  for (let at = byPid.get(pid); at && !seen.has(at.pid);) {
    if (at.pid === kobble || steered(at.command, computer.platform))
      return null;
    seen.add(at.pid);
    at = byPid.get(at.parent);
  }
  return seen.size > 0 ? found : null;
}

// Asks again, shortly, while the computer could not tell (null): the program
// that lists connections failed, or did not have this one yet. A yes or a no
// is taken as it is.
export async function askedAgain(
  look: () => Promise<boolean | null>,
  { tries = 3, pause = 150 } = {},
): Promise<boolean> {
  for (let left = tries; left > 0; left -= 1) {
    const said = await look();
    if (said !== null) return said;
    if (left > 1) await delay(pause);
  }
  return false;
}

const SYSTEMS = new Set(["darwin", "linux", "win32"]);

export async function isOwnBrowser(port: number | undefined): Promise<boolean> {
  if (!port || !SYSTEMS.has(process.platform)) return false;
  return askedAgain(() => lookedUp(port));
}

// One look at the computer; null when it could not tell.
async function lookedUp(port: number): Promise<boolean | null> {
  const pid = await holderOf(port);
  if (pid === null) return null;
  if (!sameView(pid)) return false;
  const { path, all } = await programsWith(pid);
  if (path === "" || !all.some((one) => one.pid === pid)) return null;
  const found = isOwn(pid, path, all, process.pid, await thisComputer());
  if (!found) return false;
  return found.check === null || signed(found.check);
}

async function thisComputer(): Promise<Computer> {
  return {
    platform: process.platform,
    home: homedir(),
    webApps: process.platform === "darwin" ? await webAppsOnMac() : null,
    ...windowsFolders(),
  };
}

const signed = (path: string): Promise<boolean> =>
  process.platform === "win32" ? signedOnWindows(path) : signedOnMac(path);

// The program's file, and every program running.
async function programsWith(
  pid: number,
): Promise<{ path: string; all: Program[] }> {
  if (process.platform === "win32") {
    const all = await programsOnWindows();
    return { path: all.find((one) => one.pid === pid)?.file ?? "", all };
  }
  const [path, all] = await Promise.all([fileOf(pid), programs()]);
  return { path, all };
}

// On Linux an agent's shell (bubblewrap) has a view of the disk of its own.
// What it starts stays in it, also a browser that let go of its parents, so
// only a browser with Kobble's own view counts. One installed as a Flatpak or
// a Snap has its own too, and is let in by hand.
export function sameView(
  pid: number,
  viewOf: (pid: number) => string = (one) =>
    linkOf(`/proc/${String(one)}/ns/mnt`),
  system: string = process.platform,
): boolean {
  if (system !== "linux") return true;
  const own = viewOf(process.pid);
  return own !== "" && viewOf(pid) === own;
}

// The program whose end of a connection on this computer has this port.
async function holderOf(port: number): Promise<number | null> {
  if (process.platform === "win32") return holderOnWindows(port);
  if (process.platform === "linux") return holderInProc(port);
  const said = await output("/usr/sbin/lsof", [
    ...["-nP", "-w", "-a", "-F", "pn"],
    ...[`-iTCP:${String(port)}`, "-sTCP:ESTABLISHED"],
  ]);
  return holderIn(said, port);
}

// From lsof's field output (`p<pid>`, then `n<from>-><to>` lines): the one
// that connects from this port, not the one it is connected to.
export function holderIn(lsofOutput: string, port: number): number | null {
  let pid = 0;
  for (const line of lsofOutput.split("\n")) {
    if (line.startsWith("p")) pid = Number(line.slice(1)) || 0;
    else if (pid && line.split("->")[0]?.endsWith(`:${String(port)}`))
      return pid;
  }
  return null;
}

// The file that really runs. What a program was started as (a Mac's `ps`
// shows that) is chosen by whoever starts it, so it says nothing.
export async function fileOf(pid: number): Promise<string> {
  if (process.platform === "linux") return linkOf(`/proc/${String(pid)}/exe`);
  const said = await output(
    "/usr/sbin/lsof",
    ["-nP", "-w", "-a", "-p", String(pid), "-d", "txt", "-F", "n"],
    // Otherwise a letter outside ASCII comes escaped.
    { ...process.env, LC_ALL: "en_US.UTF-8" },
  );
  return runningFileIn(said);
}

// The files a program has in memory, as lsof names them (`n<path>` lines): a
// Mac lists the program itself first, then what it loads.
export function runningFileIn(lsofOutput: string): string {
  const named = lsofOutput.split("\n").find((line) => line.startsWith("n"));
  return named?.slice(1) ?? "";
}

async function programs(): Promise<Program[]> {
  const said = await output("/bin/ps", ["-axww", "-o", "pid=,ppid=,command="]);
  return said.split("\n").flatMap((line) => {
    const [pid, parent, ...command] = line.trim().split(" ").filter(Boolean);
    return command.length === 0
      ? []
      : [
          {
            pid: Number(pid),
            parent: Number(parent),
            command: command.join(" "),
          },
        ];
  });
}
