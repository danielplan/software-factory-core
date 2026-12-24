// Doodle's comparison table (the `draw` tool, kind table): two or three ways
// side by side, a row per point, the recommended one marked. It is one face
// of a question `ask` puts to the team (question-board.ts); the board keeps
// it as a choice, as older boards keep theirs.

import { ASKED_AREAS } from "@software-factory/core";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import type { Option, Point } from "./board-things.ts";
import { fromOf } from "./from-input.ts";

const way = z.object({
  key: z
    .string()
    .optional()
    .describe("A way to change (A, B); none: a new one."),
  name: z
    .string()
    .optional()
    .describe("Two to five words, no letter: “Always on at work”."),
  means: z
    .string()
    .optional()
    .describe("One short line: what it means for the product."),
});

type Way = z.infer<typeof way>;

// The table's part of the `draw` tool's input.
export const TABLE_INPUT = {
  ways: z.array(way).optional().describe("kind table: its columns."),
  removeWays: z
    .array(z.string())
    .optional()
    .describe("kind table with id: letters to take off."),
  recommended: z
    .string()
    .optional()
    .describe("kind table: your pick (its letter)."),
  points: z
    .array(
      z.object({
        label: z.string().describe("What is compared: Cost, Where data lives."),
        cells: z
          .record(z.string(), z.string())
          .describe('Each way\'s answer by its letter: {A: "Free", B: "€5"}.'),
      }),
    )
    .max(6)
    .optional()
    .describe("kind table: its rows."),
  area: z
    .enum(ASKED_AREAS)
    .optional()
    .describe("kind table: the part of the plan it decides."),
  sources: z
    .array(z.object({ url: z.string(), title: z.string() }))
    .max(6)
    .optional()
    .describe("kind table: the pages its facts came from."),
};

// A way's `means` is its difference.
const optionsOf = (ways: Way[]): Partial<Option>[] =>
  ways.map(({ key, name, means }) => ({
    ...(key ? { key } : {}),
    ...(name ? { name } : {}),
    ...(means ? { difference: means } : {}),
  }));

// The settings a table takes beside its columns and rows.
function settingsOf(a: Record<string, unknown>) {
  return {
    ...(typeof a["recommended"] === "string"
      ? { recommended: a["recommended"] }
      : {}),
    ...(a["area"] === undefined ? {} : { area: a["area"] as string }),
    ...(a["sources"] === undefined
      ? {}
      : { sources: a["sources"] as { url: string; title: string }[] }),
  };
}

function changeTable(
  a: Record<string, unknown>,
  id: string,
  title: string,
  points: Point[],
): Act {
  const removed = a["removeWays"] as string[] | undefined;
  return {
    act: "change",
    id,
    ...(title ? { title } : {}),
    ...(a["ways"] ? { options: optionsOf(a["ways"] as Way[]) } : {}),
    ...(removed ? { removeOptions: removed } : {}),
    ...(points.length > 0 ? { points } : {}),
    ...settingsOf(a),
  };
}

export function tableAct(a: Record<string, unknown>): Act {
  const points = Array.isArray(a["points"]) ? (a["points"] as Point[]) : [];
  const title = typeof a["title"] === "string" ? a["title"].trim() : "";
  if (typeof a["id"] === "string")
    return changeTable(a, a["id"], title, points);
  if (!title) throw new Refused("A table needs its question (title).");
  // Without rows there is nothing to compare: the question is asked in the
  // chat alone (ask).
  if (points.length === 0)
    throw new Refused(
      "A table needs its rows (points): what the ways are compared on. A simple question is only asked in the chat (ask).",
    );
  return {
    act: "choice",
    title,
    options: optionsOf((a["ways"] as Way[] | undefined) ?? []),
    points,
    ...settingsOf(a),
    ...fromOf(a),
  };
}
