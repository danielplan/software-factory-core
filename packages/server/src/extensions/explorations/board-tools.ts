// The kobold's tools in an exploration's conversation, served over MCP (the
// standard way to give Claude new actions): it looks at the board, draws,
// puts a choice and records its answer, removes and arranges things, writes
// the plan, asks, calls the Expert, parks another idea, works the made-up
// world, hands off, and has the prototype's copy to build in. Each answers
// with what it did and, for the board's tools, the whole board. Only the
// conversation's own Claude Code has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import { answerMcp, toolAnswer } from "../../mcp.ts";
import type { Act } from "./board-acts.ts";
import { addWorldTools } from "./world-tools.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { addPlanTool, type CardTools } from "./card-tools.ts";
import { addDropTool, type Drop } from "./drop-tool.ts";
import { addHandOffTool, type HandOff } from "./hand-off-tool.ts";
import { addIdeaTool } from "./idea-tool.ts";
import { addAskTool, type AskTool } from "./ask-tool.ts";
import { addExpertTool } from "./expert-tool.ts";
import {
  addArrangeTool,
  ARRANGE_TOOLS,
  type BoardTool,
} from "./arrange-tools.ts";
import { CHOICE_TOOL } from "./choice-tool.ts";
import { addDrawTool } from "./draw-tool.ts";
import type { PageAsked } from "./page-tool.ts";
import { addPrototypeTool, type PrototypeTool } from "./prototype-tool.ts";

export type BoardTools = {
  token: string;
  act: (act: Act) => string | Promise<string>;
  look: () => string;
  point: (id: string) => string;
  rename: (change: { title?: string; idea?: string }) => string;
  // Puts a web page on the board, photographed in the background.
  addPage: (asked: PageAsked) => string;
  // Keeps another idea as a signal in Signals.
  addIdea: (idea: { title: string; idea: string }) => string;
  // Asks the Expert, on the team's word.
  askExpert: (asked: string) => string;
  // The prototype's copy to build in: start, variant, keep.
  prototype: PrototypeTool;
  handOff: HandOff;
  // Drops the exploration, on the team's own words.
  drop: Drop;
  // The made-up world its prototypes share, and the exploration's id.
  world: { worlds: ExplorationWorlds; id: string };
} & CardTools &
  AskTool;

const TOOLS: BoardTool[] = [CHOICE_TOOL, ...ARRANGE_TOOLS];

// What the tools that put things on the board and sort them need: the Expert
// has some of them (expert-tools.ts), without a page photo or pointing.
export type ThingsOn = {
  act: (act: Act) => string | Promise<string>;
  addPage?: (asked: PageAsked) => string;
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
  if (has("draw")) addDrawTool(server, on);
  if (has("arrange")) addArrangeTool(server, on);
  for (const tool of TOOLS.filter((one) => has(one.name)))
    server.registerTool(
      tool.name,
      { description: tool.description, inputSchema: tool.input },
      (args) => toolAnswer(() => on.act(tool.act(args))),
    );
}

function serverFor(on: BoardTools): McpServer {
  const server = new McpServer({ name: "board", version: "1.0.0" });
  addThingTools(server, on);
  server.registerTool(
    "look_at_board",
    {
      description:
        "The whole board: its things with their ids, and the arrows.",
    },
    () => toolAnswer(() => on.look()),
  );
  server.registerTool(
    "name_exploration",
    {
      description:
        "The exploration's title (a few words) or its idea card: the team's idea in their own words, one short line.",
      inputSchema: {
        title: z.string().optional(),
        idea: z.string().optional(),
      },
    },
    (args) => toolAnswer(() => on.rename(args)),
  );
  addAskTool(server, on);
  addIdeaTool(server, on.addIdea);
  addExpertTool(server, on.askExpert);
  addPrototypeTool(server, on.prototype);
  addHandOffTool(server, on.handOff);
  addDropTool(server, on.drop);
  addPlanTool(server, on);
  addWorldTools(server, on.world.worlds, on.world.id);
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
