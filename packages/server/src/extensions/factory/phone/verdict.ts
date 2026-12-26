// What the last real start of each simulator said on this computer, and
// whether its owner put the warning away. About the computer, so it is kept
// in Kobble's home folder, never with a project.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Platform } from "./computer.ts";

// Why a start failed, as the page words it, with what the tool said.
export type Why = "expo-go" | "no-boot" | "other";

export type Verdict = { ok: true } | { ok: false; why: Why; detail: string };

export type Kept = {
  android?: Verdict;
  ios?: Verdict;
  // "Not on this computer".
  dismissed?: boolean;
};

const fileIn = (folder: string) => join(folder, "phone.json");

export function readKept(folder: string): Kept {
  try {
    return JSON.parse(readFileSync(fileIn(folder), "utf8")) as Kept;
  } catch {
    return {};
  }
}

export function keep(folder: string, change: Kept): void {
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    fileIn(folder),
    JSON.stringify({ ...readKept(folder), ...change }, null, 2),
  );
}

export const keepVerdict = (
  folder: string,
  platform: Platform,
  verdict: Verdict,
): void => {
  keep(folder, { [platform]: verdict });
};
