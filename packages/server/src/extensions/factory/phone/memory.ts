// Whether this computer has room for a simulator now. Measured in the
// try-out: an Android emulator takes about 4.9 GB and Expo's bundler 0.5 GB.
// The iPhone's figure is an estimate until it is measured on a Mac.

import { execFileSync } from "node:child_process";
import { freemem } from "node:os";

import type { Platform } from "./computer.ts";

const GB = 1024 ** 3;
export const NEEDED: Record<Platform, number> = {
  android: 5.5 * GB,
  ios: 4 * GB,
};

// macOS calls only its untouched pages free; what it gives back on demand
// (inactive and speculative pages) is free for a new program too.
export function macAvailable(vmStat: string): number {
  const size = Number(/page size of (\d+) bytes/.exec(vmStat)?.[1] ?? 4096);
  const pages = (name: string) =>
    Number(new RegExp(`Pages ${name}:\\s+(\\d+)`).exec(vmStat)?.[1] ?? 0);
  return (pages("free") + pages("inactive") + pages("speculative")) * size;
}

export function availableMemory(): number {
  if (process.platform !== "darwin") return freemem();
  try {
    return macAvailable(
      execFileSync("/usr/bin/vm_stat", { encoding: "utf8", timeout: 5_000 }),
    );
  } catch {
    return freemem();
  }
}
