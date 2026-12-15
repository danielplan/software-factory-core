// Doodle's tool to ask the Expert, when the team asks for it in words ("what
// would an expert say?", "have someone look at it"): the Expert answers in
// the chat with one point, in a minute or two, as its own message.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

export function addExpertTool(
  server: McpServer,
  ask: (asked: string) => string,
) {
  server.registerTool(
    "call_expert",
    {
      description:
        'Asks the Expert, when the team asks for one in words ("what would an expert say?", "have someone look at it"). The Expert is a member of this chat who looks at product, screens and tech together; it answers in the chat with one point, in its own message, in a minute or two, and you hear it with the team\'s next words. Call it by yourself only once, right after you open up technical ways, to weigh each (cost, quality, what is hard to undo); otherwise never: it jumps in on its own at the moments that matter, and the team can write @Expert.',
      inputSchema: {
        asked: z
          .string()
          .min(1)
          .describe("What the team wants to know, in their words."),
      },
    },
    (args) => toolAnswer(() => ask(args.asked)),
  );
}
