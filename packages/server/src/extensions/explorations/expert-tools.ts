// The Expert's tools when the team presses Do it on its point, served over
// MCP like Doodle's (board-tools.ts): the same ones for notes, diagrams,
// choices, changing and taking things off and arrows, plus a change to the
// prototype its point is about, which goes to Doodle. Each answers with what
// it did and the board now. Only that point's own Claude Code has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import { answerMcp, toolAnswer } from "../../mcp.ts";
import type { Act } from "./board-acts.ts";
import { addThingTools } from "./board-tools.ts";

export type ExpertTools = {
  token: string;
  act: (act: Act) => string;
  look: () => string;
  // A change to the point's prototype, for Doodle.
  change: (change: string) => string;
};

// The board tools the Expert has: the ones that put things down and change
// them, never the ones that talk, ask, make prototypes or hand off.
const THING_TOOLS = [
  "add_note",
  "add_diagram",
  "add_choice",
  "change_thing",
  "remove_thing",
  "link",
  "unlink",
];

function serverFor(on: ExpertTools): McpServer {
  const server = new McpServer({ name: "board", version: "1.0.0" });
  addThingTools(server, on.act, THING_TOOLS);
  server.registerTool(
    "look_at_board",
    {
      description:
        "The whole board: its things with their ids, and the arrows.",
    },
    () => toolAnswer(() => on.look()),
  );
  server.registerTool(
    "change_prototype",
    {
      description:
        "Ask Doodle to change the prototype your point is about: Doodle builds the change in the prototype's own copy of the code (a few minutes; the board shows it running again). Say what to change, complete: the build knows nothing else of your point.",
      inputSchema: {
        change: z.string().min(1).describe("What to change, complete."),
      },
    },
    (args) => toolAnswer(() => on.change(args.change)),
  );
  return server;
}

export async function answerExpertTools(
  incoming: IncomingMessage,
  response: ServerResponse,
  on: ExpertTools,
  body: unknown,
): Promise<void> {
  if (incoming.headers[COACH_HEADER] !== on.token) {
    response.writeHead(403, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Only this point's Expert." }));
    return;
  }
  await answerMcp(incoming, response, serverFor(on), body);
}
