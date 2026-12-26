// Doodle's `card` tool: a new card on the board, or a change to one, which is
// a new version of it.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { CARD_FORMATS } from "@software-factory/core";

import { toolAnswer } from "../../mcp.ts";
import type { Act } from "./board-acts.ts";

export function addCardTool(
  server: McpServer,
  on: { act: (act: Act) => string | Promise<string> },
): void {
  server.registerTool(
    "card",
    {
      description: [
        "Makes a card on the board, or changes one (give its id): a change is a new version, the one before is kept.",
        "A card has no type: write into it whatever helps, as HTML (ready styles and examples in your cards/) or Markdown.",
        "In HTML, kobble.answer(words, state) says what was tapped or set, as the person's own words; kobble.state is what was last set.",
        "It loads nothing from outside.",
      ].join(" "),
      inputSchema: {
        id: z.string().optional().describe("The card to change."),
        title: z.string().min(1).max(120).optional(),
        content: z.string().optional(),
        format: z
          .enum(CARD_FORMATS)
          .optional()
          .describe("html (default) or md."),
        from: z.string().optional().describe("A new card: arrow from here."),
        label: z.string().optional().describe("The arrow's word or two."),
      },
    },
    (args) => toolAnswer(() => on.act({ act: "card", ...args })),
  );
}
