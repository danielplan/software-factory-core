// The project's own hooks around a release (factory.json): `release.after`,
// run once a release of the project is made (the core publishes its
// package with it; a product could deploy), and `upgrade.after`, run in
// Kobble's own upgrade's copy before its commit (a team whose git hooks ask
// for a row in its change log adds it there). Each is one command, run
// through the shell in a folder, with what it needs to know in FACTORY_*
// settings, stopped with all it started after its time.

import { spawn } from "node:child_process";
import { join } from "node:path";

import {
  COMPANY_FILE,
  FACTORY_FOLDER,
  readCompany,
} from "@software-factory/core";
import { stopTree } from "@software-factory/launcher";

export type HookName = "release" | "upgrade";

// The command the project declares for the moment, as the folder's own
// factory.json says it; none without one.
export function hookIn(folder: string, name: HookName): string | null {
  const read = readCompany(join(folder, FACTORY_FOLDER, COMPANY_FILE));
  if ("problem" in read) return null;
  return read.company[name]?.after ?? null;
}

// The last lines a hook said, enough to see why it failed.
const SHOWN_LINES = 30;
const HOUR = 60 * 60_000;

export function lastLines(output: string, most = SHOWN_LINES): string {
  return output.trimEnd().split(/\r?\n/).slice(-most).join("\n");
}

// Runs the command in the folder; what it said, or an error with its last
// lines when it fails or runs past its time.
export function runHook(
  folder: string,
  command: string,
  env: Record<string, string>,
  limitMs = HOUR,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd: folder,
      shell: true,
      detached: process.platform !== "win32",
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ...env, FORCE_COLOR: "0", NO_COLOR: "1" },
    });
    let output = "";
    const collect = (chunk: Buffer) => {
      output += chunk.toString();
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    const limit = setTimeout(() => {
      output += `\nStopped after ${String(limitMs / 60_000)} minutes.`;
      stopTree(child.pid);
    }, limitMs);
    child.on("error", (error) => {
      clearTimeout(limit);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(limit);
      if (code === 0) resolve(output);
      else
        reject(
          new Error(
            `\`${command}\` failed (exit ${String(code)}):\n${lastLines(output)}`,
          ),
        );
    });
  });
}
