// The kobold's tools in an exploration's conversation, served over MCP (the
// standard way to give Claude new actions): it looks at the board, adds
// notes, diagrams, choices and web pages, changes and removes things, links and
// unlinks them with a short label, groups them under a topic, points at a
// thing (the person's view moves there), marks the prototype to build, and
// starts making an
// option's prototype. Each answers with
// what it did and the whole board. Beside them, the made-up world's tools
// (world-tools.ts). Only the conversation's own Claude Code
// has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import { answerMcp, toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import type { Option, Point } from "./board-things.ts";
import { addWorldTools } from "./world-tools.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { addDeeperTool, type Way } from "./deeper.ts";
import { addCardTools, type CardTools } from "./card-tools.ts";
import { addHandOffTool } from "./hand-off-tool.ts";
import { addIdeaTool } from "./idea-tool.ts";
import { addAskTool, type AskTool, addWrapTool } from "./ask-tool.ts";
import { addExpertTool } from "./expert-tool.ts";
import { extras, extrasOf, option, points } from "./choice-input.ts";
import { type Dug, type MakeAsked, START } from "./makers.ts";
import { ARRANGE_TOOLS, type BoardTool } from "./arrange-tools.ts";
import { CONCEPT_TOOL } from "./concept-tool.ts";
import { FROM, fromOf } from "./from-input.ts";
import { addPageTool, type PageAsked } from "./page-tool.ts";
import { addTryTool, type TryPrototype } from "./try-tool.ts";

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
  change: (prototype: string, change: string, bigger: boolean) => string;
  another: (
    prototype: string,
    way: { name: string; difference: string },
  ) => string;
  handOff: (split: boolean) => Promise<string>;
  // Where a prototype runs, started, for the kobold to try in its browser.
  tryPrototype: TryPrototype;
  deeper: (prototype: string, keep: string, ways: Way[]) => Dug;
  // The made-up world its prototypes share, and the exploration's id.
  world: { worlds: ExplorationWorlds; id: string };
} & CardTools &
  AskTool;

const TOOLS: BoardTool[] = [
  {
    name: "add_note",
    description:
      "A sticky note: one fact, need, worry or decision in a few words (at most about 15). Several small notes, not one long one.",
    input: { text: z.string().min(1).max(140), ...FROM },
    act: (a) => ({ act: "note", text: String(a.text), ...fromOf(a) }),
  },
  CONCEPT_TOOL,
  {
    name: "add_diagram",
    description:
      "A simple Mermaid flowchart in plain words (the steps of a journey, who talks to whom, the stages something goes through); about ten boxes at most (more than 12 is refused), no developer words. Draw it top to bottom (flowchart TD), at most four boxes side by side, inside subgraphs too: wrap a long row into rows. When it needs more, draw two diagrams (one per part or stage), so each reads whole on the board.",
    input: { title: z.string().min(1), diagram: z.string().min(1), ...FROM },
    act: (a) => ({
      act: "diagram",
      title: String(a.title),
      diagram: String(a.diagram),
      ...fromOf(a),
    }),
  },
  {
    name: "add_choice",
    description:
      "A real choice: the question that has to be decided and its options (A, B, C), each a short title (two to five words) with one short line in its difference (at most 90 letters: what you get or give up with it), and the one you recommend (its letter), which the board marks. When the options trade things off, add the points they differ on (at most six): the card shows them side by side as a table, a row per point and a cell per option. Say the part of the plan it decides (area), how the team answers it (mode: one option by default; several to tick, scope to sort each into now/later/not, order to rank, amount for a number on a scale) and the pages its facts came from (sources). A yes or no is a choice of two options.",
    input: {
      title: z.string().min(1),
      options: z.array(option),
      points: points
        .optional()
        .describe("The trade-offs: a row per point, a short cell per option."),
      recommended: z
        .string()
        .optional()
        .describe("The option you recommend (A, B …)."),
      ...extras,
      ...FROM,
    },
    act: (a) => ({
      ...extrasOf(a),
      act: "choice",
      title: String(a.title),
      options: a.options as Partial<Option>[],
      ...(Array.isArray(a.points) ? { points: a.points as Point[] } : {}),
      ...(typeof a.recommended === "string"
        ? { recommended: a.recommended }
        : {}),
      ...fromOf(a),
    }),
  },
  {
    name: "change_thing",
    description:
      "Change a thing by its id: a note's text, a title, a diagram, a choice's options (change by letter, add without one, removeOptions by letter), its points (the whole table again; [] takes it off), the option you recommend, its area, how it is answered (mode; changing it clears the answers), its scale (amount) or its sources (the whole list again).",
    input: {
      id: z.string(),
      text: z.string().optional(),
      title: z.string().optional(),
      diagram: z.string().optional(),
      options: z.array(option).optional(),
      removeOptions: z.array(z.string()).optional(),
      points: points.optional(),
      recommended: z.string().optional(),
      ...extras,
    },
    act: (a) => ({ act: "change", ...(a as { id: string }) }),
  },
  {
    name: "remove_thing",
    description:
      "Take a thing off the board, with its arrows. A prototype too, once the team says it is not to be built (a broken first version, say): not the one agreed to build (take that back first, with `agree`) and not one being made. Its branch stays.",
    input: { id: z.string() },
    act: (a) => ({ act: "remove", id: String(a.id) }),
  },
  {
    name: "link",
    description:
      "An arrow from one thing to another, with a short label (a word or two). For a new thing, give `from` when you add it instead: it comes with its arrow.",
    input: { from: z.string(), to: z.string(), label: z.string().optional() },
    act: (a) => ({
      act: "link",
      from: String(a.from),
      to: String(a.to),
      label: typeof a.label === "string" ? a.label : "",
    }),
  },
  {
    name: "unlink",
    description: "Take an arrow off.",
    input: { from: z.string(), to: z.string() },
    act: (a) => ({ act: "unlink", from: String(a.from), to: String(a.to) }),
  },
  ...ARRANGE_TOOLS,
];

function serverFor(on: BoardTools): McpServer {
  const server = new McpServer({ name: "board", version: "1.0.0" });
  for (const tool of TOOLS)
    server.registerTool(
      tool.name,
      { description: tool.description, inputSchema: tool.input },
      (args) => toolAnswer(() => on.act(tool.act(args))),
    );
  server.registerTool(
    "look_at_board",
    {
      description:
        "The whole board: its things with their ids, and the arrows.",
    },
    () => toolAnswer(() => on.look()),
  );
  server.registerTool(
    "point_at",
    {
      description:
        "Point at a thing while you talk about it: the person's view moves there.",
      inputSchema: { id: z.string() },
    },
    (args) => toolAnswer(() => on.point(args.id)),
  );
  server.registerTool(
    "name_exploration",
    {
      description:
        "The exploration's title (a few words) or its idea card: the team's idea in their own words, at most one short line.",
      inputSchema: {
        title: z.string().optional(),
        idea: z.string().optional(),
      },
    },
    (args) => toolAnswer(() => on.rename(args)),
  );
  addAskTool(server, on);
  addWrapTool(server, on);
  addIdeaTool(server, on.addIdea);
  addPageTool(server, on.addPage);
  addExpertTool(server, on.askExpert);
  addPrototypeTools(server, on);
  addDeeperTool(server, on.deeper);
  addHandOffTool(server, on.handOff);
  addCardTools(server, on);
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
        "Start making the exploration's prototype, made in its one copy of the code in a few minutes; it appears on the board at once. Of a choice (choice): its options as variants (all of them unless you name some), the team switches between them on the board; calling it again for options not made yet adds them as variants; for a new choice, its options replace the variants, on top of the variant shown so far. When there is one obvious way, give that way instead (way) and draw no choice: the prototype is that way alone, and another idea next to it is change_prototype with newIdea. Say in one line what you started.",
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
              .describe("What it is, complete enough for the maker."),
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

// Change a prototype: in place, or as a new idea beside it (decision 0037).
function addChangePrototype(server: McpServer, on: BoardTools): void {
  server.registerTool(
    "change_prototype",
    {
      description:
        "Change a prototype that is already on the board, as the team asks; the maker changes it in its copy in a few minutes and the board shows it running again. Decide yourself whether it is a change or a new idea, by one test: would the team ever want to compare it with what is there now? No: a change (a fix, a word, a colour, a threshold, Fix it from the Expert), made in place on the idea they are on (name the variant when it is one variant's). Yes: a new idea (newIdea, with a short name), made beside the one they are on so they compare both running; four at most. Say which in one line (\"I'll try this as a new idea next to A\"). Use it whenever the team wants a prototype different; a note does not change it.",
      inputSchema: {
        prototype: z.string().describe("The prototype's letter (A, A2 …)."),
        change: z
          .string()
          .min(1)
          .describe(
            "What to change, in the team's words, complete; for a new idea, how it differs, complete enough for the maker.",
          ),
        bigger: z
          .boolean()
          .optional()
          .describe(
            "True for a bigger change: a new screen, layout or step (a few minutes); false or none for a small one (a word, a colour, a button moved).",
          ),
        newIdea: z
          .boolean()
          .optional()
          .describe(
            "True when it is a new idea to compare with the one the team is on, made beside it; false or none for a change in place.",
          ),
        idea: z
          .string()
          .min(1)
          .max(60)
          .optional()
          .describe("The new idea's short name, a few words (with newIdea)."),
      },
    },
    (args) =>
      toolAnswer(() =>
        args.newIdea === true
          ? on.another(args.prototype, {
              name: args.idea ?? firstWords(args.change),
              difference: args.change,
            })
          : on.change(args.prototype, args.change, args.bigger === true),
      ),
  );
}

// A new idea's name when none was given: its first few words.
function firstWords(words: string): string {
  return words.trim().split(/\s+/).slice(0, 5).join(" ");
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
