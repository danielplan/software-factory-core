// Doodle's tool to ask the Expert: the Expert answers in the chat with one
// point, in a minute or two, as its own message. When to ask it unasked is
// the Expert's own words (the description at the head of its SKILL.md), which
// a team changes, never a rule in the code.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

export function addExpertTool(
  server: McpServer,
  ask: (asked: string) => string,
  when: string,
) {
  server.registerTool(
    "call_expert",
    {
      description: [
        "Asks the Expert, a member of this chat who looks at product, screens and tech together. It answers in the chat with one point, in its own message, in a minute or two; you hear it with the team's next words.",
        "Ask it when the team asks for it in words, and by yourself at the moments it names for itself, unless the team's way says otherwise:",
        `“${when}”`,
        "The read as the plan is sent happens by itself: never ask for that one.",
      ].join(" "),
      inputSchema: {
        asked: z
          .string()
          .min(1)
          .describe(
            "What to look at, in a line: the team's words, or what just happened (a way was picked, the app runs).",
          ),
      },
    },
    (args) => toolAnswer(() => ask(args.asked)),
  );
}
