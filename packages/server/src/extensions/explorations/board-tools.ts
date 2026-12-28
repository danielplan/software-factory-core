// Doodle's tools in an exploration's conversation, served over MCP (the
// standard way to give Claude new actions), one for each in its tools.md:
// card, arrange, look, ask, write_plan, run_app, call_expert, park, send and
// drop (searching is Claude Code's own). Only the conversation's own Claude
// Code has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import { answerMcp } from "../../mcp.ts";
import type { Act } from "./board-acts.ts";
import type { Seen } from "./board-look.ts";
import { addPlanTool, type CardTools } from "./card-tools.ts";
import { addDropTool, type Drop } from "./drop-tool.ts";
import { addHandOffTool, type HandOff } from "./hand-off-tool.ts";
import { addIdeaTool } from "./idea-tool.ts";
import { addAskTool, type AskTool } from "./ask-tool.ts";
import { addExpertTool } from "./expert-tool.ts";
import { addArrangeTool } from "./arrange-tools.ts";
import { addCardTool } from "./card-tool.ts";
import { addRunAppTool, type RunApp } from "./run-app-tool.ts";

export type BoardTools = {
  token: string;
  act: (act: Act) => string | Promise<string>;
  look: () => string;
  // The same as pictures: the board, and the card asked for.
  see: (card?: string) => Promise<Seen[]>;
  point: (id: string) => string;
  // Keeps another idea as a signal in Signals.
  addIdea: (idea: { title: string; idea: string }) => string;
  // Asks the Expert, and the words that say when it is asked unasked.
  askExpert: (asked: string) => Promise<string>;
  expertWhen: string;
  // The running app, on a card (run-app-tool.ts).
  runApp: RunApp;
  handOff: HandOff;
  // Drops the exploration, on the team's own words.
  drop: Drop;
} & CardTools &
  AskTool;

// What the tools that put things on the board and sort them need: the Expert
// has some of them (expert-tools.ts), without pointing.
export type ThingsOn = {
  act: (act: Act) => string | Promise<string>;
  point?: (id: string) => string;
};

// The tools that put things on the board and change them, each answering
// with what it did.
export function addThingTools(
  server: McpServer,
  on: ThingsOn,
  only?: readonly string[],
): void {
  const has = (name: string) => !only || only.includes(name);
  if (has("card")) addCardTool(server, on);
  if (has("arrange")) addArrangeTool(server, on);
}

function serverFor(on: BoardTools): McpServer {
  const server = new McpServer({ name: "board", version: "1.0.0" });
  addThingTools(server, on, ["card", "arrange"]);
  server.registerTool(
    "look",
    {
      description:
        "The whole board: its things with their ids, the arrows, and a picture of the board as the person sees it. Give a card's id for its own picture too.",
      inputSchema: {
        card: z
          .string()
          .optional()
          .describe("A thing's id, to see it at its own size."),
      },
    },
    async ({ card }) => ({
      content: [
        { type: "text" as const, text: on.look() },
        ...(await on.see(card)),
      ],
    }),
  );
  addAskTool(server, on);
  addIdeaTool(server, on.addIdea);
  addExpertTool(server, on.askExpert, on.expertWhen);
  addRunAppTool(server, on.runApp);
  addHandOffTool(server, on.handOff);
  addDropTool(server, on.drop);
  addPlanTool(server, on);
  return server;
}

export async function answerBoardTools(
  incoming: IncomingMessage,
  response: ServerResponse,
  on: BoardTools,
  body: unknown,
): Promise<void> {
  if (incoming.headers[COACH_HEADER] !== on.token) {
    response.writeHead(403, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Only this exploration's kobold." }));
    return;
  }
  await answerMcp(incoming, response, serverFor(on), body);
}
