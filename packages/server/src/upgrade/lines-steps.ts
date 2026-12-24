// Refactor and Record learnings are no longer steps of the build line: the
// team's own lines (factory/lines.json) that leave one out by name lose the
// name.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  LINES_FILE,
  linesFileSchema,
  RETIRED_STEPS,
} from "@software-factory/core";

import type { Migrated } from "./migrations.ts";

export function retiredStepsLeftOut(root: string): Migrated {
  const none = { done: [], left: [] };
  const file = join(root, LINES_FILE);
  if (!existsSync(file)) return none;
  let contents: unknown;
  try {
    contents = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return none;
  }
  const read = linesFileSchema.safeParse(contents);
  if (!read.success) return none;
  const retired = (step: string) => RETIRED_STEPS.includes(step);
  if (!read.data.lines.some((line) => line.leaveOut.some(retired))) return none;
  const lines = read.data.lines.map((line) => ({
    ...line,
    leaveOut: line.leaveOut.filter((step) => !retired(step)),
  }));
  writeFileSync(file, `${JSON.stringify({ lines }, null, 2)}\n`);
  return {
    done: [
      `Took Refactor and Record learnings out of your lines in factory/${LINES_FILE}: Build does both now.`,
    ],
    left: [],
  };
}
