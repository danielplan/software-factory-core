// Sieve's tools, served over MCP (the standard way to give an agent new
// actions) for its one run, as tools.md lists them.

import { GROUP_ICONS } from "@software-factory/core";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import { checkRecurs } from "./recurring.ts";
import type { SieveDeps } from "./sieve-deps.ts";
import { listSignals, listTickets, read, search } from "./sieve-read.ts";
import { remember, takeOut } from "./sieve-take.ts";
import { putAway, writeTicket } from "./sieve-write.ts";

const kind = z.enum(["bug", "wish", "feedback"]);

const TICKET = {
  ticket: z.string().optional().describe("G-2: the one to change; none: new."),
  title: z.string().max(120).optional(),
  text: z.string().optional(),
  group: z.string().max(60).optional(),
  type: kind.optional(),
  way: z.enum(["clear", "easy", "open"]).optional(),
  agreed: z
    .string()
    .optional()
    .describe("clear: the file of the product, or the card (#41)."),
  question: z.string().optional().describe("open: the question to decide."),
  signals: z.array(z.string()).optional().describe("Signals to put on it."),
  recurs: z
    .array(z.number().int().positive())
    .optional()
    .describe("Fixed before, seen again: the finished cards that fixed it."),
  joins: z
    .array(z.string())
    .optional()
    .describe("Other tickets one change answers too: joined into this one."),
  card: z.number().int().optional().describe("The open card about the same."),
  exploration: z.string().optional().describe("X-1: the one about the same."),
  again: z.string().optional().describe("D-1: the dismissed one, heard again."),
  icon: z.enum(GROUP_ICONS).optional().describe("For a new group."),
  next: z.string().optional().describe("Suggest it for Next: why, in a line."),
};

export function sieveServer(deps: SieveDeps): McpServer {
  const server = new McpServer({ name: "sieve", version: "1.0.0" });
  // Every tool refuses once somebody pressed Stop.
  const answer = (act: () => string | Promise<string>) =>
    toolAnswer(() => {
      if (deps.stopped()) throw new Refused("Stop was pressed: end now.");
      return act();
    });
  server.registerTool(
    "list_signals",
    {
      description: "What people said: the new ones, or all of them.",
      inputSchema: { all: z.boolean().optional() },
    },
    ({ all }) => answer(() => listSignals(deps, all ?? false)),
  );
  server.registerTool(
    "list_tickets",
    { description: "All groups and tickets, also finished and dismissed." },
    () => answer(() => listTickets(deps)),
  );
  server.registerTool(
    "read",
    {
      description: "Opens one signal, interview or ticket in full.",
      inputSchema: { id: z.string() },
    },
    ({ id }) => answer(() => read(deps, id)),
  );
  server.registerTool(
    "search",
    {
      description: "Cards, explorations and released versions.",
      inputSchema: { words: z.string() },
    },
    ({ words }) => answer(() => search(deps, words)),
  );
  addWriting(server, deps, answer);
  return server;
}

function addWriting(
  server: McpServer,
  deps: SieveDeps,
  answer: (
    act: () => string | Promise<string>,
  ) => ReturnType<typeof toolAnswer>,
): void {
  server.registerTool(
    "write_ticket",
    {
      description:
        "Makes or changes a ticket, with its way out and its group. A new one needs title, text, group, way and signals.",
      inputSchema: TICKET,
    },
    (asked) =>
      answer(async () => {
        await checkRecurs(deps, asked);
        return writeTicket(deps, asked);
      }),
  );
  server.registerTool(
    "put_away",
    {
      description: "Files signals that need no ticket, with a reason.",
      inputSchema: { signals: z.array(z.string()).min(1), reason: z.string() },
    },
    ({ signals, reason }) => answer(() => putAway(deps, signals, reason)),
  );
  server.registerTool(
    "take_out_a_signal",
    {
      description:
        "Copies one thing somebody said out of a long text, word for word.",
      inputSchema: {
        interview: z.string(),
        quote: z.string(),
        meant: z.string().describe("One plain line, without names."),
        type: kind,
      },
    },
    (asked) => answer(() => takeOut(deps, asked)),
  );
  server.registerTool(
    "remember",
    {
      description: "Adds a line to “Our way”.",
      inputSchema: { line: z.string() },
    },
    ({ line }) => answer(() => remember(deps, line)),
  );
}
