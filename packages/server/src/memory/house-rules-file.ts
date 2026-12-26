// The team's confirmed house rules in the shared memory, one a line, in
// rules/house-rules.md, where every agent reads them in full and anybody may
// change them.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { MEMORY } from "@software-factory/core";

const BULLET = /^- (.+)$/;
const TITLE = "# What the team decided should always hold\n\n";

const fileIn = (factory: string): string =>
  join(factory, MEMORY, "rules", "house-rules.md");

// The rules the file says; null when there is no such file.
export function rulesWritten(factory: string): string[] | null {
  try {
    return readFileSync(fileIn(factory), "utf8")
      .split("\n")
      .flatMap((line) => BULLET.exec(line.trim())?.[1]?.trim() ?? [])
      .filter(Boolean);
  } catch {
    return null;
  }
}

// The file says these rules; what else is written there stays. Without a
// memory, or with no rule to start the file with, nothing is written.
export function writeRules(factory: string, rules: string[]): void {
  const file = fileIn(factory);
  if (!existsSync(join(factory, MEMORY))) return;
  if (!existsSync(file) && rules.length === 0) return;
  const before = existsSync(file) ? readFileSync(file, "utf8") : TITLE;
  const others = before
    .split("\n")
    .filter((line) => !BULLET.test(line.trim()))
    .join("\n")
    .trimEnd();
  const lines = rules.map((rule) => `- ${rule.replaceAll(/\s+/g, " ")}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${[others, "", ...lines].join("\n").trimEnd()}\n`);
}

// A lasting id for a rule somebody wrote into the file by hand.
export function idOfRule(rule: string): string {
  const hash = createHash("sha256").update(rule).digest("hex").slice(0, 8);
  return `H-${String(Number.parseInt(hash, 16))}`;
}
