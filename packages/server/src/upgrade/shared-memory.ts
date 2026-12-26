// The shared memory comes to a factory from before it: its three folders and
// README, and what was learned until now, carried over once: the Expert's
// confirmed house rules and the lines Sieve added to its own page. A memory
// that is there is left as it is.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { MEMORY, startMemory } from "@software-factory/core";

import { rulesWritten, writeRules } from "../memory/house-rules-file.ts";
import type { Migrated } from "./migrations.ts";

function confirmedRules(root: string): string[] {
  try {
    const read = JSON.parse(
      readFileSync(
        join(root, "kobble", "reviewers", "house-rules.json"),
        "utf8",
      ),
    ) as { rules: { text: string; state: string }[] };
    return read.rules
      .filter((rule) => rule.state === "confirmed")
      .map((rule) => rule.text);
  } catch {
    return [];
  }
}

function houseRules(root: string): string[] {
  const rules = confirmedRules(root);
  if (rules.length === 0 || rulesWritten(root) !== null) return [];
  writeRules(root, rules);
  return [
    `Carried the Expert's house rules into ${MEMORY}/rules/house-rules.md.`,
  ];
}

// The "- " lines after the page's example comment: where Sieve added them.
function sievesLines(page: string): string[] {
  const end = page.lastIndexOf("-->");
  return page
    .slice(end < 0 ? 0 : end + 3)
    .split("\n")
    .filter((line) => line.startsWith("- "));
}

function sieveLines(root: string): string[] {
  const page = join(root, "sieve", "docs", "our-way.md");
  const file = join(root, MEMORY, "taste", "signals.md");
  if (!existsSync(page) || existsSync(file)) return [];
  const before = readFileSync(page, "utf8");
  const lines = sievesLines(before);
  if (lines.length === 0) return [];
  writeFileSync(
    file,
    `# How the team likes its signals and tickets\n\n${lines.join("\n")}\n`,
  );
  const carried = new Set(lines);
  const rest = before
    .split("\n")
    .filter((line) => !carried.has(line))
    .join("\n")
    .trimEnd();
  writeFileSync(page, `${rest}\n`);
  return [
    `Carried what Sieve had added to sieve/docs/our-way.md into ${MEMORY}/taste/signals.md.`,
  ];
}

export function sharedMemory({ root }: { root: string }): Migrated {
  const made = startMemory(root)
    ? [`Added the shared memory in ${MEMORY}/ (taste/, facts/, rules/).`]
    : [];
  // taste/ is where Sieve's lines go; a team that took it out keeps it so.
  const lines = existsSync(join(root, MEMORY, "taste")) ? sieveLines(root) : [];
  return { done: [...made, ...houseRules(root), ...lines], left: [] };
}
