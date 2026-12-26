// Two versions of one file brought together: changes in different places are
// both kept, and where both changed the same place the newer holds.

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "@software-factory/core";

// null: the file is not there.
export type Version = string | null;
export type Merged = { text: Version; clashed: boolean };

export async function merge(
  ours: Version,
  base: Version,
  theirs: Version,
  newer: "ours" | "theirs",
): Promise<Merged> {
  if (theirs === base || ours === theirs)
    return { text: ours, clashed: false };
  if (ours === base) return { text: theirs, clashed: false };
  // Taken away on one side and changed on the other: what was said stays.
  if (ours === null || theirs === null)
    return { text: ours ?? theirs, clashed: false };
  const folder = mkdtempSync(join(tmpdir(), "memory-merge-"));
  try {
    const [a = "", b = "", c = ""] = [ours, base ?? "", theirs].map(
      (text, at) => {
        const path = join(folder, String(at));
        writeFileSync(path, text);
        return path;
      },
    );
    try {
      return {
        text: await run("git", ["merge-file", "-p", a, b, c]),
        clashed: false,
      };
    } catch {
      return {
        text: await run("git", ["merge-file", "-p", `--${newer}`, a, b, c]),
        clashed: true,
      };
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
