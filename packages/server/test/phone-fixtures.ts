// A made-up computer and simulator for the phone tests.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Computer } from "../src/extensions/factory/phone/computer.ts";
import type { Device } from "../src/extensions/factory/phone/device.ts";

export const folderOf = () => mkdtempSync(join(tmpdir(), "phone-"));

// Everything is there, unless `has` says which paths are.
export const computerWith = (
  platform: NodeJS.Platform,
  has?: string[],
): Computer => ({
  platform,
  env: {},
  home: "/home/someone",
  exists: (path) => has?.some((one) => path.includes(one)) ?? true,
  list: () => (has ? [] : ["phone.ini"]),
  writable: () => !has,
});

export const deviceOf = (closed: string[]): Device => ({
  platform: "android",
  id: "made-up",
  open: () => Promise.resolve(),
  onClosed: () => {},
  close: () => {
    closed.push("closed");
    return Promise.resolve();
  },
});

export async function soon(holds: () => boolean): Promise<void> {
  for (let i = 0; i < 400 && !holds(); i++)
    await new Promise((done) => setTimeout(done, 5));
  if (!holds()) throw new Error("It did not happen.");
}
