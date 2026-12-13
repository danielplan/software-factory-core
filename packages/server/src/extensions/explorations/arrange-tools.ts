// Doodle's board tools that sort out what is there rather than add to it
// (served with the others, board-tools.ts): decide (record the team's
// answer), remove, arrange (an arrow, a group, a point), and agree (the
// prototype the team will build).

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
    name: "remove",
    description:
      "Take a thing off the board, with its arrows. A prototype too, once the team says it is not to be built; not the agreed one (take that back with agree first).",
    input: { id: z.string() },
    act: (a) => ({ act: "remove", id: String(a.id) }),
  },
  {
    name: "agree",
    description:
      "Mark the prototype the team will build (agreed: true), or take that back. One at most, with one variant (its letter) when it has several.",
    input: {
      id: z.string(),
      agreed: z.boolean(),
      variant: z.string().optional(),
    },
    act: (a) => ({
      act: "agree",
      id: String(a.id),
      agreed: a.agreed === true,
      ...(typeof a.variant === "string" && a.variant
        ? { variant: a.variant.toUpperCase() }
        : {}),
    }),
  },
];

// The act an arrow or a group is.
type Arranged = {
  arrow?: { from: string; to: string; label?: string; off?: boolean };
  group?: { title: string; ids: string[] };
  point?: string;
};

export function arrangeAct(args: Arranged): Act {
  const arrow = args.arrow;
  if (args.group)
    return { act: "group", title: args.group.title, ids: args.group.ids };
  if (!arrow) throw new Refused("Give one of arrow, group or point.");
  if (arrow.off) return { act: "unlink", from: arrow.from, to: arrow.to };
  return {
    act: "link",
    from: arrow.from,
    to: arrow.to,
    label: arrow.label ?? "",
  };
}

// Exactly one of an arrow, a group or a point.
function refuseUnlessOne(args: Arranged): void {
  const given = [args.arrow, args.group, args.point].filter(
    (one) => one !== undefined,
  );
  if (given.length !== 1)
    throw new Refused("Give one of arrow, group or point.");
}

export function addArrangeTool(
  server: McpServer,
  on: { act: (act: Act) => string; point?: (id: string) => string },
): void {
  server.registerTool(
    "arrange",
    {
      description:
        "One of: arrow (from, to, a label of a word or two; off true takes it away), group (things under one topic title of a few words; an empty title ungroups; renaming is grouping again), point (the team's view moves to a thing you talk about).",
      inputSchema: {
        arrow: z
          .object({
            from: z.string(),
            to: z.string(),
            label: z.string().optional(),
            off: z.boolean().optional(),
          })
          .optional(),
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
      toolAnswer(() => {
        refuseUnlessOne(args);
        if (args.point === undefined) return on.act(arrangeAct(args));
        if (!on.point)
          throw new Refused("Pointing is for talking to the team.");
        return on.point(args.point);
      }),
  );
}
