// Doodle's `drop` tool: drops the exploration on the team's own words or
// pick, as the Drop button does (actions.ts). Without those words in what the
// team said since Doodle's last answer, it refuses.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { CoachMessage } from "../../api.ts";
import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";

export type Drop = (words: string) => Promise<string>;

const plain = (text: string) =>
  text
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// What the team said since Doodle's last answer.
function saidNow(messages: readonly CoachMessage[]): string[] {
  const after = messages.findLastIndex((one) => one.from === "coach") + 1;
  return messages
    .slice(after)
    .filter((one) => one.from === "owner")
    .map((one) => ` ${plain(one.text)} `);
}

export function dropping(
  on: { id: string; messages: () => readonly CoachMessage[] },
  drop: (id: string) => Promise<string[]>,
): Drop {
  return async (words) => {
    const asked = plain(words);
    if (!asked || !saidNow(on.messages()).some((m) => m.includes(` ${asked} `)))
      throw new Refused(
        `${on.id} is still open: the team did not say that just now. Drop it only on their own words or pick; you may suggest it.`,
      );
    let kept: string[];
    try {
      kept = await drop(on.id);
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      throw new Refused(
        `Dropping failed, ${on.id} is still open (${why}). Tell the team it is still open and that the Drop button is at the top of the page.`,
      );
    }
    const copies =
      kept.length > 0
        ? `Its prototypes stopped; kept on the disk, with work that could not be saved: ${kept.join(", ")}.`
        : "Its prototypes stopped and their copies are gone.";
    return `${on.id} is dropped, its conversation kept. ${copies} Say so in one short sentence, with what was found, and end your answer.`;
  };
}

export function addDropTool(server: McpServer, drop: Drop): void {
  server.registerTool(
    "drop",
    {
      description:
        "Drop this exploration, as the Drop button does: nothing is built or handed off, its prototypes stop and their copies go. Only when the team said or picked it just now, never on your own judgement. It is dropped only once this answers so; never say it otherwise.",
      inputSchema: {
        words: z
          .string()
          .describe(
            "The team's words (or the answer they picked) that ask to drop, copied exactly from their last message.",
          ),
      },
    },
    ({ words }) => toolAnswer(() => drop(words)),
  );
}
