// The team's own build lines, read from the factory's folder
// (factory/lines.json, core lines.ts): nothing there means every card walks
// the default line. A file that cannot be read gives no lines and says why.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Available,
  type FlowLine,
  LINES_FILE,
  lineOf,
  loadFactory,
  narrowFlow,
  orderFlow,
  readLines,
  type TeamLine,
} from "@software-factory/core";

import { typeOf } from "./cards/cards.ts";

export type TeamLines = { lines: TeamLine[]; problems: string[] };

// The team's lines on the default line, from the factory's folder.
export function teamLines(root: string, flow: FlowLine): TeamLines {
  const file = join(root, LINES_FILE);
  if (!existsSync(file)) return { lines: [], problems: [] };
  let contents: unknown;
  try {
    contents = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return {
      lines: [],
      problems: [`factory/${LINES_FILE} is not JSON.`],
    };
  }
  return readLines(contents, flow);
}

// The line a card walks: the team's line its labels choose, or the
// default one.
export function cardFlow(
  root: string,
  flow: FlowLine,
  labels: string[],
): FlowLine {
  const line = lineOf(labels, teamLines(root, flow).lines);
  if (!line) return flow;
  // A bug's fix is always checked: the check asks whether it corrects the
  // cause (cards labelled "type: bug").
  const leaveOut =
    typeOf(labels) === "bug"
      ? line.leaveOut.filter((step) => step !== "check-feature")
      : line.leaveOut;
  return narrowFlow(flow, { ...line, leaveOut });
}

// The installed extensions' line, as the factory's files are now; none
// while the factory cannot be read.
export function installedFlow(
  root: string,
  available: Available,
): FlowLine | null {
  const loaded = loadFactory(root, available);
  return "problem" in loaded ? null : orderFlow(loaded.extensions);
}

// The name of the team's line a card's labels choose; none: the default.
export function lineNameOf(
  root: string,
  available: Available,
  labels: string[],
): string | null {
  const flow = installedFlow(root, available);
  if (!flow) return null;
  return lineOf(labels, teamLines(root, flow).lines)?.name ?? null;
}
