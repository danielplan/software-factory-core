// The explorer's tool for another idea that comes up in an exploration: it
// is kept as a signal in Signals, as Sprocket keeps one.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

// Another idea that came up, kept as a signal.
export function addIdeaTool(
  server: McpServer,
  addIdea: (idea: { title: string; idea: string }) => string,
) {
  server.registerTool(
    "add_exploration",
    {
      description:
        "Parks another idea that came up (not this exploration's) as a signal in Signals, where the team decides what to do with it, as Sprocket does. Only once the team agreed to what you will add; then say it is kept as a signal, with its number.",
      inputSchema: {
        title: z.string().min(1).describe("A few words."),
        idea: z
          .string()
          .describe(
            "The idea in the team's own words, with what was said about it here, in a line or two.",
          ),
      },
    },
    (args) => toolAnswer(() => addIdea(args)),
  );
}
