// Where the project's factory answers while it runs: its port and process,
// kept in the factory folder's settings/ (which git never sees) from the
// moment it listens until it stops, so a command in the project finds it.

import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const RUNNING_FILE = "settings/running.json";

type Running = { port: number; pid: number };

// Kept once the factory listens.
export function keepRunning(factory: string, port: number): void {
  if (!existsSync(join(factory, "settings"))) return;
  const running: Running = { port, pid: process.pid };
  writeFileSync(join(factory, RUNNING_FILE), `${JSON.stringify(running)}\n`);
}

// Let go of when it stops; only this process's own.
export function forgetRunning(factory: string): void {
  if (readRunning(factory)?.pid === process.pid)
    rmSync(join(factory, RUNNING_FILE), { force: true });
}

// The port the factory answers on now; null when it does not run.
export function runningPort(factory: string): number | null {
  const running = readRunning(factory);
  return running && alive(running.pid) ? running.port : null;
}

function readRunning(factory: string): Running | null {
  try {
    const read = JSON.parse(
      readFileSync(join(factory, RUNNING_FILE), "utf8"),
    ) as Partial<Running>;
    return typeof read.port === "number" && typeof read.pid === "number"
      ? { port: read.port, pid: read.pid }
      : null;
  } catch {
    return null;
  }
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
