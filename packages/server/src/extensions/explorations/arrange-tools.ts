// Doodle's board tools that sort out what is there rather than add to it
// (served with the others, board-tools.ts): decide (record the team's
// answer), pick_way (settle ways the team worked on past), remove, arrange
// (an arrow, a group, a point), and agree (the prototype the team will
// build).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";

export type BoardTool = {
  name: string;
  description: string;
  input: z.ZodRawShape;
  act: (args: Record<string, unknown>) => Act;
};

export const ARRANGE_TOOLS: BoardTool[] = [
  {
    name: "decide",
    description:
      "Record the team's answer to a choice, once they gave it in words: way (its letter; null takes it back), or for the other modes picked (letters ticked), scope ({A: now | later | not}), order (letters, first first) or value (a number).",
    input: {
      id: z.string(),
      way: z.string().nullable().optional(),
      picked: z.array(z.string()).optional(),
      scope: z.record(z.string(), z.enum(["now", "later", "not"])).optional(),
      order: z.array(z.string()).optional(),
      value: z.number().nullable().optional(),
    },
    act: ({ id, way, ...answer }) => {
      if (way !== undefined)
        return {
          act: "choose",
          id: String(id),
          option: typeof way === "string" ? way.toUpperCase() : null,
        };
      return { act: "answer", id: String(id), ...answer };
    },
  },
  {
    name: "pick_way",
    description: [
      "Settle ways the team never tapped Pick this way on, because they went on past them:",
      "the way a prototype is built on, or the way they keep working in, is the pick.",
      "The others are removed.",
      'Say so in one line ("We\'re working in B, so I took B"); never ask them to tap it.',
      "Not for a real open choice between ways: that stays theirs.",
    ].join(" "),
    input: { id: z.string().describe("The drawing of that way.") },
    act: (a) => ({ act: "pick-way", id: String(a.id) }),
  },
  {
    name: "remove",
    description:
      "Take a thing off the board, with its arrows. A prototype too, once the team says it is not to be built: its app stops, its copy of the code is not deleted. This does not drop the exploration (that is `drop`).",
    input: { id: z.string() },
    act: (a) => ({ act: "remove", id: String(a.id) }),
  },
];

// The act an arrow or a group is.
type Arranged = {
  away?: { ids: string[]; instead?: string };
  back?: string[];
  arrow?: { from: string; to: string; label?: string; off?: boolean };
  group?: { title: string; ids: string[] };
  point?: string;
};

export function arrangeAct(args: Arranged): Act {
  const arrow = args.arrow;
  if (args.away) return { act: "away", ...args.away };
  if (args.back) return { act: "back", ids: args.back };
  if (args.group)
    return { act: "group", title: args.group.title, ids: args.group.ids };
  if (!arrow) throw new Refused(ONE_OF);
  if (arrow.off) return { act: "unlink", from: arrow.from, to: arrow.to };
  return {
    act: "link",
    from: arrow.from,
    to: arrow.to,
    label: arrow.label ?? "",
  };
}

const ONE_OF = "Give one of arrow, away, back, group or point.";

// Exactly one of them.
function refuseUnlessOne(args: Arranged): void {
  const given = [
    args.arrow,
    args.away,
    args.back,
    args.group,
    args.point,
  ].filter((one) => one !== undefined);
  if (given.length !== 1) throw new Refused(ONE_OF);
}

export function addArrangeTool(
  server: McpServer,
  on: {
    act: (act: Act) => string | Promise<string>;
    point?: (id: string) => string;
  },
): void {
  server.registerTool(
    "arrange",
    {
      description: [
        "One of: arrow (from, to, a label of a word or two; off true takes it away),",
        "away (puts cards away, never deleted; instead: the card taken, they are listed under it),",
        "back (brings cards put away back),",
        "group (things under one topic title of a few words; an empty title ungroups; renaming is grouping again),",
        "point (the team's view moves to a thing you talk about).",
      ].join(" "),
      inputSchema: {
        arrow: z
          .object({
            from: z.string(),
            to: z.string(),
            label: z.string().optional(),
            off: z.boolean().optional(),
          })
          .optional(),
        away: z
          .object({
            ids: z.array(z.string()).min(1),
            instead: z.string().optional(),
          })
          .optional(),
        back: z.array(z.string()).min(1).optional(),
        group: z
          .object({
            title: z.string().max(40),
            ids: z.array(z.string()).min(1),
          })
          .optional(),
        point: z.string().optional(),
      },
    },
    (args) =>
      toolAnswer(async () => {
        refuseUnlessOne(args);
        if (args.point === undefined) return on.act(arrangeAct(args));
        if (!on.point)
          throw new Refused("Pointing is for talking to the team.");
        return on.point(args.point);
      }),
  );
}
