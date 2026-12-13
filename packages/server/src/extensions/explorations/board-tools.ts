// The kobold's tools in an exploration's conversation, served over MCP (the
// standard way to give Claude new actions): it looks at the board, draws,
// puts a choice and records its answer, removes and arranges things, writes
// the plan, asks, calls the Expert, parks another idea, works the made-up
// world, hands off, and (until the next card) makes prototypes. Each answers
// with what it did and, for the board's tools, the whole board. Only the
// conversation's own Claude Code has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import { answerMcp, toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { addWorldTools } from "./world-tools.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { addDeeperTool, type Way } from "./deeper.ts";
import { addPlanTool, type CardTools } from "./card-tools.ts";
import { addHandOffTool, type HandOff } from "./hand-off-tool.ts";
import { addIdeaTool } from "./idea-tool.ts";
import { addAskTool, type AskTool } from "./ask-tool.ts";
import { addExpertTool } from "./expert-tool.ts";
import { type Dug, type MakeAsked, START } from "./makers.ts";
import {
  addArrangeTool,
  ARRANGE_TOOLS,
  type BoardTool,
} from "./arrange-tools.ts";
import { CHOICE_TOOL } from "./choice-tool.ts";
import { addDrawTool } from "./draw-tool.ts";
import type { PageAsked } from "./page-tool.ts";
import { addTryTool, type TryPrototype } from "./try-tool.ts";
import { addChangePrototype } from "./change-tool.ts";

export type BoardTools = {
  token: string;
  act: (act: Act) => string;
  look: () => string;
  point: (id: string) => string;
  rename: (change: { title?: string; idea?: string }) => string;
  // Puts a web page on the board, photographed in the background.
  addPage: (asked: PageAsked) => string;
  // Parks another idea as an exploration of its own, waiting.
  addIdea: (idea: { title: string; idea: string }) => string;
  // Asks the Expert, on the team's word.
  askExpert: (asked: string) => string;
  // Starts making the prototype of a choice's option, or changing one (a
  // bigger change: a new screen, layout or step).
  make: (...asked: MakeAsked) => string;
  change: (
    prototype: string,
    change: string,
    bigger: boolean,
    variant?: string,
  ) => string;
  another: (
    prototype: string,
    way: { name: string; difference: string },
  ) => string;
  handOff: HandOff;
  // Where a prototype runs, started, for the kobold to try in its browser.
  tryPrototype: TryPrototype;
  deeper: (prototype: string, keep: string, ways: Way[]) => Dug;
  // The made-up world its prototypes share, and the exploration's id.
  world: { worlds: ExplorationWorlds; id: string };
} & CardTools &
  AskTool;

const TOOLS: BoardTool[] = [CHOICE_TOOL, ...ARRANGE_TOOLS];

// What the tools that put things on the board and sort them need: the Expert
// has some of them (expert-tools.ts), without a page photo or pointing.
export type ThingsOn = {
  act: (act: Act) => string;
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
  addPrototypeTools(server, on);
  addDeeperTool(server, on.deeper);
  addHandOffTool(server, on.handOff);
  addPlanTool(server, on);
  addWorldTools(server, on.world.worlds, on.world.id);
  return server;
}

// A choice's id, or the one way: exactly one of them.
function madeFrom(args: { choice?: string; way?: Way }): string | Way {
  if (args.choice && args.way)
    throw new Refused("Give a choice or one way, not both.");
  const from = args.choice ?? args.way;
  if (!from) throw new Refused("Give the choice, or the one way (way).");
  return from;
}

// Making the prototype (of a choice, or of one way), and changing one.
function addPrototypeTools(server: McpServer, on: BoardTools): void {
  server.registerTool(
    "make_prototype",
    {
      description:
        "Start building the exploration's prototype yourself, in its one copy of the code, in a few minutes; it appears on the board at once, and the chat waits until it is ready (the team cannot write meanwhile). One prototype is built at a time: one asked while another is being built waits its turn. Of a choice (choice): its options as variants (all of them unless you name some), the team switches between them on the board; calling it again for options not made yet adds them as variants; for a new choice, its options replace the variants, on top of the variant shown so far. When there is one obvious way, give that way instead (way) and draw no choice: the prototype is that way alone, and another idea next to it is change_prototype with newIdea. Say in one line what you are building.",
      inputSchema: {
        choice: z
          .string()
          .optional()
          .describe("The choice's id (choice-1); or give way instead."),
        way: z
          .object({
            name: z.string().min(1).describe("A short name for the way."),
            difference: z
              .string()
              .min(1)
              .describe("What it is, complete enough to build from."),
          })
          .optional()
          .describe("The one obvious way, when there is no choice to make."),
        options: z
          .array(z.string())
          .optional()
          .describe("The options' letters (A, B …); none: all of them."),
        opens: z
          .string()
          .regex(/^[/#?]/)
          .optional()
          .describe(
            "The page the change is on, where the prototype opens: a path (/orders) or a page of an app that keeps its pages after # (#build).",
          ),
        start: START,
      },
    },
    (args) =>
      toolAnswer(() =>
        on.make(madeFrom(args), args.options ?? [], args.opens, args.start),
      ),
  );
  addChangePrototype(server, on);
  addTryTool(server, on.tryPrototype);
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
