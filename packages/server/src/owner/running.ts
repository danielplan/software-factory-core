// Where the project's factory answers while it runs: its port and process,
// kept in the factory folder's settings/ (which git never sees) from the
// moment it listens until it stops, so a command in the project finds it,
// and a second Kobble does not start on the same project.

import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { alive, answers } from "../processes.ts";

export const RUNNING_FILE = "settings/running.json";

// `page`: where the owner opens it, when not on this port (the hub's).
type Running = { port: number; pid: number; page?: string };

// Kept once the factory listens.
export function keepRunning(
  factory: string,
  port: number,
  page?: string,
): void {
  if (!existsSync(join(factory, "settings"))) return;
  const running: Running = {
    port,
    pid: process.pid,
    ...(page ? { page } : {}),
  };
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

// The address of the Kobble that runs this project's factory now; null when
// none does. Its process must still be there and its port answer: a file
// left by a crash holds nobody back.
export async function otherKobble(factory: string): Promise<string | null> {
  const running = readRunning(factory);
  if (!running || !alive(running.pid)) return null;
  const address = `http://localhost:${String(running.port)}`;
  if (!(await answers(address))) return null;
  return running.page ?? address;
}

export const alreadyRunning = (address: string): string =>
  `Kobble is already running on this project, at ${address}. Use that one, or stop it first.`;

function readRunning(factory: string): Running | null {
  try {
    const read = JSON.parse(
      readFileSync(join(factory, RUNNING_FILE), "utf8"),
    ) as Partial<Running>;
    return typeof read.port === "number" && typeof read.pid === "number"
      ? {
          port: read.port,
          pid: read.pid,
          ...(typeof read.page === "string" ? { page: read.page } : {}),
        }
      : null;
  } catch {
    return null;
  }
}
