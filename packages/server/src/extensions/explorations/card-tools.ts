// The explorer's tools for the plan card (card.ts) and the choices'
// answers: it writes the card while the team talks, a part of the plan at
// a time; gives the estimate (and, when the team asks to split, the parts) from
// the builder's past cards; and records an answer the team gave in words
// to a choice answered in its own way.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ASKED_AREAS, PLAN_AREAS, type PlanArea } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import type { Answer } from "./choice-modes.ts";
import type { LineIn } from "./card.ts";
import type { HandOffPart } from "./parts.ts";

export type CardTools = {
  writeCard: (area: PlanArea, lines: LineIn[], remove: string[]) => string;
  estimateCard: (
    estimate: { low: number; high: number; like: number[] } | null,
    parts: HandOffPart[],
  ) => string;
  pastBuilds: () => Promise<string>;
  pictureCard: (
    area: (typeof ASKED_AREAS)[number],
    title: string,
    diagram: string,
  ) => string;
  answer: (id: string, answer: Answer) => string;
};

const estimate = z.object({
  low: z.number().int().positive().describe("The fewest minutes."),
  high: z.number().int().positive().describe("The most minutes."),
  like: z
    .array(z.number().int().positive())
    .max(3)
    .optional()
    .describe("The past cards most like it, by number."),
});

export function addCardTools(server: McpServer, on: CardTools): void {
  addWriteCard(server, on);
  addEstimate(server, on);
  addAnswer(server, on);
  addPicture(server, on);
}

function addPicture(server: McpServer, on: CardTools): void {
  server.registerTool(
    "picture_card",
    {
      description:
        "Draw a picture on the plan card that explains a part of it, as a Mermaid diagram in plain words: product (how the pieces of the concept connect, a small flowchart), uiux (how the screens connect and what happens on each, a flowchart or stateDiagram-v2), tech (which parts talk to which, a flowchart; what happens in order behind the screens, a sequenceDiagram; the data kept, an erDiagram). About ten boxes at most (more than 12 is refused: split it into two pictures), top to bottom (flowchart TD) with at most four side by side, inside subgraphs too, at most three pictures a part. The same title in the same part changes it; an empty diagram takes it off. It shows in the spec and in the issue the builder gets.",
      inputSchema: {
        area: z.enum(ASKED_AREAS),
        title: z.string().min(1).max(80),
        diagram: z
          .string()
          .max(4000)
          .describe("The Mermaid text alone, without ``` around it."),
      },
    },
    (args) =>
      toolAnswer(() => on.pictureCard(args.area, args.title, args.diagram)),
  );
}

function addWriteCard(server: McpServer, on: CardTools): void {
  server.registerTool(
    "write_card",
    {
      description:
        "Write the plan card, one part at a time: product (the concept: the main pieces and how they work together, the rules that hold, what happens in which case, what is left out; in the team's words, one idea per line), uiux (what people see and do: screens, flow, words, states), tech (how it works behind the screens: data, services, where keys live, cost, limits) or testing (how the builder checks it; yours alone, never ask the team). Add lines (no id), change lines (by id) or remove them. A line is agreed when the team decided it (on the board or in the talk). Anything you fill in yourself is proposed (agreed false), with a short why; mark it shapes when another reasonable choice would change what the person sees or gets: the team sees those, with your pick, before the hand-off (show_result); the rest stays proposed and is not asked. Keep lines short, plain and at the level the team talked. Update it whenever something is decided; the answer is the whole card, with what is still open.",
      inputSchema: {
        area: z.enum(PLAN_AREAS),
        lines: z
          .array(
            z.object({
              id: z
                .string()
                .optional()
                .describe("A line to change (l-3); none: a new one."),
              text: z.string().optional().describe("The line, one sentence."),
              agreed: z.boolean().optional(),
              why: z
                .string()
                .optional()
                .describe("For a proposed line: why you propose it."),
              shapes: z
                .boolean()
                .optional()
                .describe(
                  "For a proposed line: true when another reasonable choice would change what the person sees or gets (at most three at once, the ones that matter most). Never for code structure, naming, tests or internals.",
                ),
            }),
          )
          .optional(),
        remove: z.array(z.string()).optional().describe("Lines to take off."),
      },
    },
    (args) =>
      toolAnswer(() =>
        on.writeCard(args.area, args.lines ?? [], args.remove ?? []),
      ),
  );
}

function addEstimate(server: McpServer, on: CardTools): void {
  server.registerTool(
    "past_builds",
    {
      description:
        "The last cards the builder built, with how many minutes it was at work on each, and the team's limit for one card: to estimate this card by.",
    },
    () => toolAnswer(() => on.pastBuilds()),
  );
  server.registerTool(
    "estimate_card",
    {
      description:
        "How long the builder will likely be at work on the card, from the past builds most like it in size (past_builds); a wider range when less certain. Give it once the card takes shape and again when it grows. It stays one card, also over the team's limit: give parts only when the team asked to split it, then two to five, each a thin piece that works on its own, in the order to build, under the limit, with what it builds from the card. Never offer splitting yourself. This only writes them on the plan card: no card is made until hand_off (with split). null takes the estimate off.",
      inputSchema: {
        estimate: estimate.nullable(),
        parts: z
          .array(
            z.object({
              title: z.string().min(1),
              spec: z
                .string()
                .min(1)
                .describe("What this part builds, from the card's lines."),
              estimate,
            }),
          )
          .max(5)
          .optional(),
      },
    },
    (args) =>
      toolAnswer(() =>
        on.estimateCard(
          args.estimate
            ? { ...args.estimate, like: args.estimate.like ?? [] }
            : null,
          (args.parts ?? []).map((part) => ({
            ...part,
            estimate: { ...part.estimate, like: part.estimate.like ?? [] },
          })),
        ),
      ),
  );
}

function addAnswer(server: McpServer, on: CardTools): void {
  server.registerTool(
    "answer_choice",
    {
      description:
        "Record what the team answered in words on a choice answered in its own way: several (the letters ticked), scope (each letter: now, later or not), order (every letter, first first) or amount (the number). For a choice of one option, use choose_option.",
      inputSchema: {
        id: z.string(),
        picked: z.array(z.string()).optional(),
        scope: z.record(z.string(), z.enum(["now", "later", "not"])).optional(),
        order: z.array(z.string()).optional(),
        value: z.number().nullable().optional(),
      },
    },
    (args) =>
      toolAnswer(() => {
        const { id, ...answer } = args;
        return on.answer(id, answer);
      }),
  );
}
