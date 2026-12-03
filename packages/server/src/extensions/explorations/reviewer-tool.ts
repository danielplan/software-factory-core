// The explorer's tool to call a reviewer over, when the team asks for one
// ("UI expert, have a look"): the UI, tech or product expert looks at a
// thing on the board, or the whole board, in a conversation of its own.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

export function addReviewerTool(
  server: McpServer,
  call: (call: {
    by: "ui" | "tech" | "product" | "all";
    on: string | null;
    asked: string | null;
  }) => string,
) {
  server.registerTool(
    "call_reviewer",
    {
      description:
        'Calls a reviewer over, only when the team asks for one ("UI expert, have a look", "what would a tech expert say?"): the UI expert (how it looks and works for the customers), the tech expert (holes in how it works behind the screens) or the product expert (whether the plan makes sense as a whole for the business: rules that clash, numbers that do not add up, cases nobody thought of). It looks on its own, in a minute or two, and leaves its notes on the board; you hear them with the team\'s next words. With all, the three look at everything at once, as the Look at everything button does ("have a look at everything", "what do the experts say?"), and the team gets one short list of at most three points. Never call them by yourself: they speak up on their own when the team lets them.',
      inputSchema: {
        by: z
          .enum(["ui", "tech", "product", "all"])
          .describe(
            "ui: the UI expert; tech: the tech expert; product: the product expert; all: the three at once, on the whole board.",
          ),
        on: z
          .string()
          .optional()
          .describe(
            "The thing on the board it looks at (its id); none for the whole board.",
          ),
        asked: z
          .string()
          .optional()
          .describe(
            "What the team wants to know, in their words; none for its usual check.",
          ),
      },
    },
    (args) =>
      toolAnswer(() =>
        call({ by: args.by, on: args.on ?? null, asked: args.asked ?? null }),
      ),
  );
}
