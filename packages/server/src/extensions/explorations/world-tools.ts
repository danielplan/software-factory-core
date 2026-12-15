// The kobold's world tools, next to its board tools on the same MCP server:
// `world` (the made-up world the exploration's prototypes share, or a
// table's rows), `change_world` (rows, or start again from a situation),
// `make_world` (the world of a product with none: rows in its own tables,
// and the general states it offers, made from them) and `add_state` (one more state the
// kobold found, with its rows and whether the service fails or is slow) and
// `drop_state` (one that looks the same on the page, or is not handled).
// Instant: every prototype shows the change the next time it asks (within a
// few seconds), and nothing has to be made again. When to use them is in
// the exploration coach's guide ("The made-up world").

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  GENERAL_KEYS,
  KobbleRefused,
  stateKey,
  worldChangeSchema,
  WorldRefused,
  worldText,
} from "@software-factory/core";
import { z } from "zod";

import type { ExplorationWorlds } from "./worlds.ts";

const MOST_ROWS = 200;

const rows = z.array(z.record(z.string(), z.unknown()));
const tablesOf = z.record(z.string().min(1), rows);

export function addWorldTools(
  server: McpServer,
  worlds: ExplorationWorlds,
  id: string,
): void {
  addLookTool(server, worlds, id);
  addChangeTool(server, worlds, id);
  addMakeTool(server, worlds, id);
  addStateTool(server, worlds, id);
  addDropTool(server, worlds, id);
}

function addLookTool(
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
}

function addChangeTool(
  server: McpServer,
  worlds: ExplorationWorlds,
  id: string,
): void {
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

function addMakeTool(
  server: McpServer,
  worlds: ExplorationWorlds,
  id: string,
): void {
  server.registerTool(
    "make_world",
    {
      description: [
        "Make the made-up world of a product that has none: write a few rows in the product's own tables",
        "(`tables`, by their own names and columns, rows consistent with each other, times as of now),",
        "who is signed in, and which tables fill up with use",
        "(`grows`: what a person makes; the others are what is there from the start).",
        "`offer`: the general states to make from them, next to the everyday one the rows are: only the ones this change handles",
        `(${GENERAL_KEYS.join(", ")}; none by default). Call it once, early, before the prototype is built.`,
      ].join(" "),
      inputSchema: {
        tables: tablesOf,
        signed_in: z.record(z.string(), z.string()).optional(),
        grows: z.array(z.string()).optional(),
        offer: z.array(z.string()).optional(),
      },
    },
    ({ tables, signed_in, grows, offer }) =>
      said(() => {
        const unknown = (grows ?? []).filter((one) => !(one in tables));
        if (unknown.length > 0)
          return `grows names tables that are not there: ${unknown.join(", ")}.`;
        const unoffered = (offer ?? []).filter(
          (one) => !GENERAL_KEYS.includes(one),
        );
        if (unoffered.length > 0)
          return `offer names states that are not general ones: ${unoffered.join(", ")}. The general states: ${GENERAL_KEYS.join(", ")}.`;
        const world = worlds.makeWorld(
          id,
          { tables, signed_in: signed_in ?? {}, grows },
          offer,
        );
        return `Made the world (version ${String(world.version)}) with the states: ${worlds
          .names(id)
          .map((one) => one.key)
          .join(", ")}.`;
      }),
  );
}

function addStateTool(
  server: McpServer,
  worlds: ExplorationWorlds,
  id: string,
): void {
  server.registerTool(
    "add_state",
    {
      description: [
        "Add a state the prototypes can show, found while thinking the idea through (a team member's first week, an order refused, a customer with two hundred notes): every one you find, without asking.",
        "`tables`: its rows in the product's own tables (none: the world's tables now); a state with the same key is replaced.",
        "`failing`: the service behind the screens fails (the prototype shows its problem screen); `slow_ms`: it answers after that long (its loading screen).",
        "`show`: switch the prototypes to it now.",
      ].join(" "),
      inputSchema: {
        key: stateKey,
        name: z.string().trim().min(1),
        about: z.string(),
        tables: tablesOf.optional(),
        signed_in: z.record(z.string(), z.string()).optional(),
        failing: z.boolean().optional(),
        slow_ms: z.number().int().min(1).max(60_000).optional(),
        show: z.boolean().optional(),
      },
    },
    ({ key, name, about, tables, signed_in, failing, slow_ms, show }) =>
      said(() => {
        const now = worlds.world(id);
        const world = worlds.addState(
          id,
          key,
          {
            name,
            about,
            signed_in: signed_in ?? now.signed_in,
            tables: tables ?? now.tables,
            ...(failing ? { failing } : {}),
            ...(slow_ms ? { slow_ms } : {}),
          },
          show ?? false,
        );
        return world
          ? `Added the state ${key}; the prototypes show it now (version ${String(world.version)}).`
          : `Added the state ${key}: the board's switch offers it.`;
      }),
  );
}

function addDropTool(
  server: McpServer,
  worlds: ExplorationWorlds,
  id: string,
): void {
  server.registerTool(
    "drop_state",
    {
      description:
        "Take a state away again: one that looks the same as the everyday one on the page, or that the page does not handle. The team's board then no longer offers it. Never the everyday one.",
      inputSchema: { key: stateKey },
    },
    ({ key }) =>
      said(() => {
        worlds.dropState(id, key);
        return `Dropped the state ${key}: the board no longer offers it.`;
      }),
  );
}

function lookAt(worlds: ExplorationWorlds, id: string): string {
  const world = worlds.world(id);
  const names = worlds.names(id);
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
