import { z } from "zod";

// The arrow a new thing comes with: from the thing it follows on the board.
export const FROM = {
  from: z
    .string()
    .optional()
    .describe(
      "The thing this one is about, only when it is: its arrow comes in the same step, and the two sit near each other.",
    ),
  label: z.string().optional().describe("The arrow's label, a word or two."),
  group: z
    .string()
    .max(40)
    .optional()
    .describe(
      "The topic it belongs under, a few words (the same words as the group's other things): the board draws a group's things together.",
    ),
};
export const fromOf = (a: Record<string, unknown>) => ({
  ...(typeof a.from === "string" ? { from: a.from } : {}),
  ...(typeof a.label === "string" ? { label: a.label } : {}),
  ...(typeof a.group === "string" ? { group: a.group } : {}),
});
