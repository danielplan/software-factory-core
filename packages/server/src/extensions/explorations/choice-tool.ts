// Doodle's `choice` tool: the one open choice between ways, picked on the
// board (choice-rules.ts has what it refuses). Its answer is recorded with
// `decide` (arrange-tools.ts).

import { z } from "zod";

import { Refused } from "../../refused.ts";
import type { BoardTool } from "./arrange-tools.ts";
import type { Option, Point } from "./board-things.ts";
import { extras, extrasOf, points } from "./choice-input.ts";
import { FROM, fromOf } from "./from-input.ts";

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
    .describe(
      "One short line (about 90 letters is easy to read, never refused): what it means for the product, what you get or give up.",
    ),
});

type Way = z.infer<typeof way>;

// The options a choice act takes: a way's `means` is its difference.
const optionsOf = (ways: Way[]): Partial<Option>[] =>
  ways.map(({ key, name, means }) => ({
    ...(key ? { key } : {}),
    ...(name ? { name } : {}),
    ...(means ? { difference: means } : {}),
  }));

export const CHOICE_TOOL: BoardTool = {
  name: "choice",
  description:
    "Add the one open choice, or change one (id): two or three ways with really different results, picked on the board, never also asked in the question box. Each way says what it means for the product. Refused: a second open choice, more or fewer ways, a way without its line.",
  input: {
    id: z.string().optional().describe("Change this choice (its id)."),
    title: z.string().min(1).optional().describe("The question to decide."),
    ways: z.array(way).optional(),
    removeWays: z.array(z.string()).optional().describe("Letters to take off."),
    recommended: z.string().optional().describe("Your pick (its letter)."),
    points: points.optional(),
    ...extras,
    ...FROM,
  },
  act: (a) => {
    const ways = optionsOf((a.ways as Way[] | undefined) ?? []);
    const recommended =
      typeof a.recommended === "string" ? { recommended: a.recommended } : {};
    const table = Array.isArray(a.points)
      ? { points: a.points as Point[] }
      : {};
    if (typeof a.id === "string")
      return {
        act: "change",
        id: a.id,
        ...(typeof a.title === "string" ? { title: a.title } : {}),
        ...(a.ways ? { options: ways } : {}),
        ...(a.removeWays ? { removeOptions: a.removeWays as string[] } : {}),
        ...recommended,
        ...table,
        ...extrasOf(a),
      };
    if (typeof a.title !== "string" || !a.title.trim())
      throw new Refused("A choice needs its question (title).");
    return {
      ...extrasOf(a),
      act: "choice",
      title: a.title,
      options: ways,
      ...recommended,
      ...table,
      ...fromOf(a),
    };
  },
};
