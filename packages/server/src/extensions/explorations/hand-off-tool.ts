// Doodle's `hand_off` tool: hands the exploration off on the team's yes, as
// the Hand off button does, or split into smaller cards (split.ts).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Board, KobbleStore } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { ideasHeldBack } from "./card.ts";

export type HandOff = (asked: {
  split: boolean;
  variant?: string;
}) => Promise<string>;

// The prototype on the board is the one built: agreed as the hand-off goes,
// with the variant named when it has several (the newest prototype when
// there are several prototypes). None when the board has no prototype: a
// prototype is never a condition for the hand-off.
export function builtAct(board: Board, variant?: string): Act | null {
  const made = board.things.filter((one) => one.kind === "prototype");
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
// named when one is. Refused while the plan holds lines that are Doodle's
// idea, not yet answered by the team (card.ts).
export function handingOff(
  on: {
    store: () => KobbleStore;
    id: string;
    // Before it goes ahead: the Expert may ask the team something first.
    before?: () => Promise<void>;
  },
  agree: (act: Act) => unknown,
  hand: HandOff,
): HandOff {
  return async ({ split, variant }) => {
    await on.before?.();
    const held = ideasHeldBack(on.store().card(on.id));
    if (held) throw new Refused(held);
    const act = builtAct(on.store().board(on.id), variant);
    if (act) agree(act);
    return hand({ split });
  };
}

export function addHandOffTool(server: McpServer, handOff: HandOff) {
  server.registerTool(
    "hand_off",
    {
      description:
        "Hand the exploration off on the team's yes: the plan, and the prototype agreed, becomes a card in To do and the exploration closes. Refused while a choice is open, or while the plan holds a line that is your idea and the team has not answered. Over the team's limit no card is made: ask whether to build it now (call again) or make it smaller. Cards exist only once this answers with their numbers.",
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
