// Whose program is on a part's port: the folder it runs in, asked of lsof
// (macOS and Linux). Another copy of the same project (a second working
// copy, a worktree) uses the same ports, and its program must not be taken
// for this part's: it is said as a problem instead.

import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import { LSOF } from "./system-tools.ts";

// The folder the program listening on the port runs in, when it is not
// this part's (neither inside the part's folder nor around it); none when
// it is, or when it cannot be told.
export function foreignFolder(port: number, folder: string): string | null {
  const running = listenerFolder(port);
  if (!running) return null;
  // Both as they really are (on macOS /var is /private/var).
  const mine = real(resolve(folder));
  return within(running, mine) || within(mine, running) ? null : running;
}

// Whether the program listening on the port runs in this part's folder
// (or around it): this part, started outside the factory.
export function runsHere(port: number, folder: string): boolean {
  const running = listenerFolder(port);
  if (!running) return false;
  const mine = real(resolve(folder));
  return within(running, mine) || within(mine, running);
}

// The ports whose programs run inside this folder (the copy of a prototype
// the factory started before, say), lowest first; none when it cannot be
// told. Stricter than runsHere: a program around the folder is not taken.
export function portsRunningIn(folder: string): number[] {
  const listening = listeningPorts();
  if (listening.size === 0) return [];
  const mine = real(resolve(folder));
  const ports = [
    ...fields(["-a", "-p", [...listening.keys()].join(","), "-d", "cwd"]),
  ]
    .filter(([, cwd]) => within(real(cwd), mine))
    .flatMap(([pid]) => listening.get(pid) ?? []);
  return [...new Set(ports)].toSorted((a, b) => a - b);
}

// The programs that listen on TCP and run inside this folder (what a
// prototype's start left behind, say), by pid; none when it cannot be told.
export function pidsRunningIn(folder: string): number[] {
  const listening = listeningPorts();
  if (listening.size === 0) return [];
  const mine = real(resolve(folder));
  return fields(["-a", "-p", [...listening.keys()].join(","), "-d", "cwd"])
    .filter(([, cwd]) => within(real(cwd), mine))
    .map(([pid]) => Number(pid))
    .filter((pid) => pid > 0);
}

// What listens on TCP now: the ports of each program (by its pid).
function listeningPorts(): Map<string, number[]> {
  const listening = new Map<string, number[]>();
  for (const [pid, name] of fields(["-nP", "-iTCP", "-sTCP:LISTEN"])) {
    const port = Number(name.split(":").at(-1));
    if (port > 0) listening.set(pid, [...(listening.get(pid) ?? []), port]);
  }
  return listening;
}

// What lsof says of each program (its pid, as `p` lines) and its name
// (`n` lines): the pairs, in order.
function fields(args: string[]): [string, string][] {
  const pairs: [string, string][] = [];
  let pid = "";
  for (const line of (ask([...args, "-Fpn"]) ?? "").split("\n")) {
    if (line.startsWith("p")) pid = line.slice(1);
    else if (line.startsWith("n") && pid) pairs.push([pid, line.slice(1)]);
  }
  return pairs;
}

function real(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    return path;
  }
}

function within(inner: string, outer: string): boolean {
  const path = relative(outer, inner);
  return !path.startsWith("..") && !isAbsolute(path);
}

function listenerFolder(port: number): string | null {
  const pid = ask(["-nP", `-iTCP:${String(port)}`, "-sTCP:LISTEN", "-t"])
    ?.split("\n")
    .find(Boolean);
  if (!pid) return null;
  const cwd = ask(["-a", "-p", pid, "-d", "cwd", "-Fn"])
    ?.split("\n")
    .find((line) => line.startsWith("n"));
  return cwd ? real(cwd.slice(1)) : null;
}

function ask(args: string[]): string | null {
  try {
    return execFileSync(LSOF, args, {
      encoding: "utf8",
      timeout: 2000,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch (error) {
    // lsof ends with 1 when a program it was asked about is gone (one that
    // just ended, on a busy computer), after listing the others: those count.
    const { status, stdout } = error as { status?: number; stdout?: string };
    return status === 1 && stdout ? stdout : null;
  }
}
