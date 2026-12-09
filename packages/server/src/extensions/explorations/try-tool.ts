// Doodle's tool to try a prototype in its browser (doodle-browser.ts): the
// prototype started, and its address, signed in with its made-up world.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

// Where a prototype runs, started, on one variant and page when named.
export type TryPrototype = (
  prototype: string,
  want: { variant?: string; page?: string },
) => Promise<string>;

// Try a prototype in the browser: started, and its address (decision 0063).
export function addTryTool(
  server: McpServer,
  tryPrototype: TryPrototype,
): void {
  server.registerTool(
    "try_prototype",
    {
      description:
        "Start a prototype on the board and get its address, to try it yourself in your browser: to check what really happens (a flow, a state, what stays and what goes) instead of guessing from the code, or to see an idea before you suggest it. It opens signed in, with its made-up world. Name a variant and a page when you want one.",
      inputSchema: {
        prototype: z.string().describe("The prototype's letter (A, A2 …)."),
        variant: z.string().optional().describe("One variant (A, B …)."),
        page: z
          .string()
          .regex(/^[/#?]/)
          .optional()
          .describe("Another page: a path (/orders) or #page (#build)."),
      },
    },
    (args) =>
      toolAnswer(() =>
        tryPrototype(args.prototype, {
          ...(args.variant ? { variant: args.variant } : {}),
          ...(args.page ? { page: args.page } : {}),
        }),
      ),
  );
}
