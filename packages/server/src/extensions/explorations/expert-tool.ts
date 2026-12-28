// Doodle's tool to ask the Expert: it waits for what the Expert finds. When
// to ask it unasked is the Expert's own words (the description at the head of
// its SKILL.md), which a team changes, never a rule in the code.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

export function addExpertTool(
  server: McpServer,
  ask: (asked: string) => Promise<string>,
  when: string,
) {
  server.registerTool(
    "call_expert",
    {
      description: [
        "Asks the Expert and waits for what it finds.",
        "Only when the team asks for it: it reads along and reads the plan by itself.",
        `What it looks for: “${when}”`,
      ].join(" "),
      inputSchema: {
        asked: z.string().min(1).describe("What to look at, in a line."),
      },
    },
    (args) => toolAnswer(() => ask(args.asked)),
  );
}
