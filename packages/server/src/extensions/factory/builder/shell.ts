// The checks' commands, run through the system's shell with plain output
// and a time limit that stops them with all they started.

import { spawn } from "node:child_process";

import { stopTree } from "@software-factory/launcher";

import type { Shell } from "./checks.ts";

const HOUR = 60 * 60_000;

// A command in a folder, through the system's shell, with plain output and
// the settings given (the copy's, copy-env.ts), stopped after an hour.
export const realShell: Shell = (cwd, command, env) =>
  shellWithin(HOUR)(cwd, command, env);

// After its time is up a command gets this long to stop before it is
// killed outright and the check ends without it.
const GRACE = 10_000;

// A command in a folder, stopped with all it started when it runs longer
// than the limit. It runs in its own process group (not on Windows: there a
// detached command gets a console window of its own; stopTree takes the
// whole tree there): killing only the shell left `npm` and its test runner
// running, holding the output open, so the check never ended (a test
// waiting on a database that no longer answered hung a card for hours).
export function shellWithin(limitMs: number): Shell {
  return (cwd, command, env = {}) =>
    new Promise((resolve) => {
      const child = spawn(command, {
        cwd,
        shell: true,
        detached: process.platform !== "win32",
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
        env: {
          ...process.env,
          ...env,
          FORCE_COLOR: "0",
          NO_COLOR: "1",
          CI: "1",
        },
      });
      let output = "";
      let ended = false;
      let forced: NodeJS.Timeout | undefined;
      // A time limit of its own: Node's `timeout` option keeps its timer when
      // the command cannot even start.
      const limit = setTimeout(() => {
        output += `\nStopped after ${durationOf(limitMs)}.`;
        stopTree(child.pid);
        forced = setTimeout(() => {
          killGroup(child.pid);
          done(false);
        }, GRACE);
      }, limitMs);
      const done = (ok: boolean, more = "") => {
        if (ended) return;
        ended = true;
        clearTimeout(limit);
        clearTimeout(forced);
        child.stdout.destroy();
        child.stderr.destroy();
        resolve({ ok, output: output + more });
      };
      const collect = (chunk: Buffer) => {
        output += chunk.toString();
      };
      child.stdout.on("data", collect);
      child.stderr.on("data", collect);
      child.on("error", (error) => {
        done(false, `\n${error.message}`);
      });
      child.on("close", (code) => {
        done(code === 0);
      });
    });
}

// The command's whole process group killed outright, for what ignored
// being asked to stop; on Windows stopTree already forced it.
function killGroup(pid: number | undefined): void {
  if (!pid || process.platform === "win32") return;
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    // Already stopped.
  }
}

function durationOf(ms: number): string {
  if (ms === HOUR) return "an hour";
  if (ms % 60_000 === 0) return `${ms / 60_000} minutes`;
  return `${ms / 1000} seconds`;
}
