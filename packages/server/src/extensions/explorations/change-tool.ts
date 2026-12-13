// Doodle's change_prototype: a change in place, or a new idea beside it
// (decision 0037); a change for one variant marks it worked on (decision
// 0065).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import type { BoardTools } from "./board-tools.ts";

export function addChangePrototype(server: McpServer, on: BoardTools): void {
  server.registerTool(
    "change_prototype",
    {
      description:
        "Change a prototype that is already on the board, as the team asks; you change it yourself in its own copy, in a few minutes, and the board shows it running again; the chat waits until it is ready. Decide yourself whether it is a change or a new idea, by one test: would the team ever want to compare it with what is there now? No: a change (a fix, a word, a colour, a threshold, Fix it from the Expert), made in place on the idea they are on (give its variant when it is one variant's: once the team asks changes on one variant only and then nothing for 15 minutes, that one is kept and the others go, as Choose this one does). Yes: a new idea (newIdea, with a short name), made beside the one they are on so they compare both running; four at most. Say which in one line (\"I'll try this as a new idea next to A\"). Use it whenever the team wants a prototype different; a note does not change it.",
      inputSchema: {
        prototype: z.string().describe("The prototype's letter (A, A2 …)."),
        change: z
          .string()
          .min(1)
          .describe(
            "What to change, in the team's words, complete; for a new idea, how it differs, complete enough to build from.",
          ),
        bigger: z
          .boolean()
          .optional()
          .describe(
            "True for a bigger change: a new screen, layout or step (a few minutes); false or none for a small one (a word, a colour, a button moved).",
          ),
        variant: z
          .string()
          .regex(/^[A-Z]$/)
          .optional()
          .describe(
            "The variant's letter when the change is for that variant alone; none when it is for all of them.",
          ),
        newIdea: z
          .boolean()
          .optional()
          .describe(
            "True when it is a new idea to compare with the one the team is on, made beside it; false or none for a change in place.",
          ),
        idea: z
          .string()
          .min(1)
          .max(60)
          .optional()
          .describe("The new idea's short name, a few words (with newIdea)."),
      },
    },
    (args) =>
      toolAnswer(() =>
        args.newIdea === true
          ? on.another(args.prototype, {
              name: args.idea ?? firstWords(args.change),
              difference: args.change,
            })
          : on.change(
              args.prototype,
              args.change,
              args.bigger === true,
              args.variant,
            ),
      ),
  );
}

// A new idea's name when none was given: its first few words.
function firstWords(words: string): string {
  return words.trim().split(/\s+/).slice(0, 5).join(" ");
}
