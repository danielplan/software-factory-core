// Doodle's `hand_off` tool: hands the exploration off on the team's yes, as
// the Hand off button does, or split into smaller cards (split.ts).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Board } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";

export type HandOff = (asked: {
  split: boolean;
  variant?: string;
}) => Promise<string>;

// Agreeing the variant to build: the prototype the team agreed, or the only
// one there is.
export function variantAct(board: Board, variant: string): Act {
  const made = board.things.filter((one) => one.kind === "prototype");
  const one = made.find((thing) => thing.agreed) ?? made[0];
  if (!one || (made.length > 1 && !one.agreed))
    throw new Refused(
      "Several prototypes and none agreed: ask the team once which one, then agree it (agree).",
    );
  return {
    act: "agree",
    id: one.id,
    agreed: true,
    variant: variant.toUpperCase(),
  };
}

// The hand-off with the variant to build agreed first, when one is named.
export function handingOff(
  board: () => Board,
  agree: (act: Act) => unknown,
  hand: HandOff,
): HandOff {
  return ({ split, variant }) => {
    if (variant) agree(variantAct(board(), variant));
    return hand({ split });
  };
}

export function addHandOffTool(server: McpServer, handOff: HandOff) {
  server.registerTool(
    "hand_off",
    {
      description:
        "Hand the exploration off on the team's yes: the plan, and the prototype agreed, becomes a card in To do and the exploration closes. Refused while a choice is open. Over the team's limit no card is made: ask whether to build it now (call again) or make it smaller. Cards exist only once this answers with their numbers.",
      inputSchema: {
        variant: z
          .string()
          .optional()
          .describe(
            "Only with several variants: the one to build (its letter).",
          ),
        split: z
          .boolean()
          .optional()
          .describe("Only when the team asked: its parts' cards (see plan)."),
      },
    },
    ({ split, variant }) =>
      toolAnswer(() =>
        handOff({ split: split === true, ...(variant ? { variant } : {}) }),
      ),
  );
}
