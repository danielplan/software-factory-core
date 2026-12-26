// What prototype mode (mode.ts) does with the project's commands: runs one
// in a version's copy, reads what it prints and how it ends, and asks whether
// an address answers.

import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline";

import { prototypeEnv } from "../outside/closed-copy.ts";
import type { PrototypeCopy } from "./copies.ts";

// The last lines a failed command printed, to say why.
export const KEPT_LINES = 40;

// A trial counts a response below 500 as a sign the server came up.
export function answers(url: string): Promise<boolean> {
  return answersBelow(url, 500);
}

// Whether an address answers with a page, not an error page: a program that
// serves only an API answers its root with a 404.
export function servesPage(url: string): Promise<boolean> {
  return answersBelow(url, 400);
}

async function answersBelow(url: string, limit: number): Promise<boolean> {
  try {
    const reply = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return reply.status < limit;
  } catch {
    return false;
  }
}

// Every line it printed, as it prints them, and how it ended.
export async function finished(
  child: ChildProcess,
  heard: (line: string) => void = () => {},
): Promise<{ code: number; lines: string[] }> {
  const lines: string[] = [];
  for (const stream of [child.stdout, child.stderr])
    if (stream)
      createInterface({ input: stream }).on("line", (line) => {
        lines.push(line);
        heard(line);
      });
  const code = await new Promise<number>((done) => {
    child.on("error", (error) => {
      lines.push(error.message);
      done(1);
    });
    child.on("close", (status) => {
      done(status ?? 1);
    });
  });
  return { code, lines: lines.slice(-KEPT_LINES) };
}

// A project command in the copy (its own process group, so it can be
// stopped with all it started), told which version and where, and what `more`
// says (FACTORY_SITUATION). Not detached
// on Windows: there a detached command gets a console window of its own,
// its output never reaches Kobble and the preview stays on "Starting".
export function spawnIn(
  copy: PrototypeCopy,
  command: string,
  more: Record<string, string> = {},
): ChildProcess {
  return spawn(command, {
    cwd: existsSync(copy.folder) ? copy.folder : dirname(copy.folder),
    shell: true,
    detached: process.platform !== "win32",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: prototypeEnv(process.env, copy.folder, { ...copy.env, ...more }),
  });
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function keyOf(idea: string, version: string): string {
  return `${idea}/${version}`;
}
