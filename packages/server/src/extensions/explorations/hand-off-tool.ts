// Doodle's `send` tool: hands the exploration off on the team's yes, as
// the Hand off button does, or split into smaller cards (split.ts).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type Board, type KobbleStore, runsApp } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";

export type HandOff = (asked: {
  split: boolean;
  variant?: string;
}) => Promise<string>;

// The prototype on the board is the one built: agreed as the hand-off goes,
// with the variant named when it has several (the newest prototype when
// there are several prototypes). None when the board has no prototype: a
// prototype is never a condition for the hand-off.
export function builtAct(board: Board, variant?: string): Act | null {
  const made = board.things.filter(runsApp);
  const one = made.find((thing) => thing.agreed) ?? made.at(-1);
  if (!one) return null;
  const several = (one.variants?.length ?? 0) > 1;
  if (several && !variant && !one.variant)
    throw new Refused("Name the variant to build (variant).");
  return {
    act: "agree",
    id: one.id,
    agreed: true,
    ...(variant ? { variant: variant.toUpperCase() } : {}),
  };
}

// The hand-off with the prototype on the board agreed first, the variant
// named when one is.
export function handingOff(
  on: {
    store: () => KobbleStore;
    id: string;
    // What to answer when it was sent already: nothing is read or agreed
    // again.
    already?: () => string | null;
    // Before it goes ahead: nothing is read, only what waits is settled.
    before?: () => void;
  },
  agree: (act: Act) => unknown,
  hand: HandOff,
): HandOff {
  return async ({ split, variant }) => {
    const said = on.already?.();
    if (said) return said;
    on.before?.();
    const act = builtAct(on.store().board(on.id), variant);
    if (act) agree(act);
    return hand({ split });
  };
}

export function addHandOffTool(server: McpServer, handOff: HandOff) {
  server.registerTool(
    "send",
    {
      description: [
        "Send the plan to be built, only when a person said so: the plan and the running app become a card for Bolt and the exploration closes.",
        "It answers at once, while the plan is still on its way: the card in the chat says how it goes.",
        "Say you are handing it to Bolt now, and nothing about whether it worked.",
      ].join(" "),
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
