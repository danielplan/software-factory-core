// The Expert's switch is gone: how it works with a team is said in words. A
// team that had it off keeps it so, written where Doodle reads its way; a
// page they wrote themselves is left to them.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import type { Migrated } from "./migrations.ts";

const LINE = "No Expert before I ask.";

function switchedOff(file: string): boolean {
  try {
    const read = JSON.parse(readFileSync(file, "utf8")) as {
      speakUp?: unknown;
    };
    return read.speakUp === false;
  } catch {
    return false;
  }
}

export function expertSwitchSaid(root: string): Migrated {
  if (!switchedOff(join(root, "kobble", "reviewers", "settings.json")))
    return { done: [], left: [] };
  const page = join(root, "doodle", "docs", "our-way.md");
  if (existsSync(page)) {
    if (readFileSync(page, "utf8").includes(LINE))
      return { done: [], left: [] };
    return {
      done: [],
      left: [
        `The Expert's switch is gone, and yours was off. To keep it so, write “${LINE}” in factory/doodle/docs/our-way.md.`,
      ],
    };
  }
  mkdirSync(dirname(page), { recursive: true });
  writeFileSync(page, `# Our way\n\n- ${LINE}\n`);
  return {
    done: [
      "The Expert's switch is gone; yours was off, so factory/doodle/docs/our-way.md now says “No Expert before I ask.”",
    ],
    left: [],
  };
}
