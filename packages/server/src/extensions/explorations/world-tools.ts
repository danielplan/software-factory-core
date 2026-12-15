// The kobold's world tools, next to its board tools on the same MCP server:
// `world` (the made-up world the exploration's prototypes share, or a
// table's rows) and `change_world` (rows, or start again from a situation).
// Instant: every prototype shows the change the next time it asks (within a
// few seconds), and nothing has to be made again. When to use them is in
// the exploration coach's guide ("The made-up world").

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  KobbleRefused,
  worldChangeSchema,
  WorldRefused,
  worldText,
} from "@software-factory/core";
import { z } from "zod";

import type { ExplorationWorlds } from "./worlds.ts";

const MOST_ROWS = 200;

export function addWorldTools(
  server: McpServer,
  worlds: ExplorationWorlds,
  id: string,
): void {
  server.registerTool(
    "world",
    {
      description: `The made-up world the prototypes share: who is signed in, the product's tables (by their own names) with their row counts, and the situations it can start from. With a table, its rows as JSON (at most ${String(MOST_ROWS)}).`,
      inputSchema: { table: z.string().optional() },
    },
    ({ table }) =>
      said(() => {
        if (!table) return lookAt(worlds, id);
        const rows = worlds.world(id).tables[table];
        if (!rows) return `There is no table ${table}.`;
        return JSON.stringify(rows.slice(0, MOST_ROWS), null, 1);
      }),
  );
  server.registerTool(
    "change_world",
    {
      description: [
        "Change the made-up world, all at once or none; every prototype shows it within seconds.",
        "changes: `add` a row, `change` one by its id (only the columns given), `remove` one by its id,",
        "with the tables' own column names, rows consistent with each other.",
        "Or situation: start again from that one (see world).",
      ].join(" "),
      inputSchema: {
        changes: z.array(worldChangeSchema).min(1).optional(),
        situation: z.string().optional(),
      },
    },
    ({ changes, situation }) =>
      said(() => {
        if (changes && situation)
          return "Give changes or a situation, not both.";
        if (situation) {
          const world = worlds.switchTo(id, situation);
          return `The world starts again from ${world.situation}.`;
        }
        if (!changes)
          return "Give changes, or a situation to start again from.";
        const world = worlds.change(id, null, changes);
        const tables = [...new Set(changes.map((one) => one.table))];
        return `Changed ${tables.join(", ")}: the world is at version ${String(world.version)}.`;
      }),
  );
}

function lookAt(worlds: ExplorationWorlds, id: string): string {
  const world = worlds.world(id);
  const names = worlds.names();
  const name =
    names.find((one) => one.key === world.situation)?.name ?? world.situation;
  const situations = names
    .map((one) => `- ${one.key}: ${one.name}. ${one.about}`)
    .join("\n");
  return `${worldText(world, name)}\nSituations:\n${situations}`;
}

// The tool's answer, or why the world refused, in plain words.
function said(act: () => string) {
  try {
    return { content: [{ type: "text" as const, text: act() }] };
  } catch (error) {
    if (!(error instanceof WorldRefused || error instanceof KobbleRefused))
      throw error;
    return {
      content: [{ type: "text" as const, text: error.message }],
      isError: true,
    };
  }
}
