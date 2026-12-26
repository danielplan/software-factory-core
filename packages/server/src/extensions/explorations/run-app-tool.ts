// Doodle's `run_app` tool: the running app, on a card. Doodle builds in its
// own turn, with its own Edit, Write and Bash in a copy of the code; this
// tool makes the copy and the card, lists the addresses the card can open,
// has the factory open every one, and writes the made-up data the app shows.
// When Doodle is done, the factory commits and checks what was built.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ADDRESS_ICONS, worldChangeSchema } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Address } from "./addresses.ts";
import type { StartAsked } from "./makers.ts";
import type { DataAsked } from "./run-app-data.ts";

// What the tool does, each answering with where to build and what to do
// next. A card is named by its id.
export type RunApp = {
  start: (asked: StartAsked) => Promise<string>;
  addresses: (card: string, addresses: Address[]) => string;
  // The factory opens every address in a fresh browser: what it saw.
  check: (card: string) => Promise<string>;
  // Where it runs, when Doodle found a server the card does not know.
  found: (card: string, address: string) => string;
  data: (asked: DataAsked) => string;
};

const page = z
  .string()
  .regex(/^[/#?]/)
  .describe(
    "A path inside the app (/orders?day=sold-out) or a page of an app that keeps its pages after # (#build).",
  );

const rows = z.array(z.record(z.string(), z.unknown()));

const input = {
  action: z
    .enum(["start", "addresses", "check", "found", "data"])
    .describe(
      [
        "start: the copy of the code to build in, ready and running: a new card (give title, and about), or the card that runs it again (give card and change).",
        "addresses: every address the card can open, each with a plain name (Most days, Sold out, First visit), whole, whenever a screen is added or moves. The first is how the card opens.",
        "check: the factory opens every address in a fresh browser, one picture of each, and tells you what does not open, what looks the same as another, and what changes when opened again; read the pictures and compare each with its name.",
        "Say it is ready only when all of them work, and check again after every fix.",
        "found: you found it running at an address the card does not know: the card opens there. Only a local address (127.0.0.1 or localhost) served from the copy's own folder is accepted.",
        "data: the made-up data the app shows: `tables` (their own names and columns) to write them, or `changes` to rows that are there. Look up what is there in the exploration's world.json.",
      ].join(" "),
    ),
  card: z
    .string()
    .optional()
    .describe("The card that runs the app, by its id."),
  title: z
    .string()
    .min(1)
    .max(120)
    .optional()
    .describe("start, new: the card's title."),
  about: z
    .string()
    .max(600)
    .optional()
    .describe("start, new: what the card shows, in a few plain words."),
  basedOn: z
    .array(z.string())
    .optional()
    .describe(
      "start: the ids of the cards it is built from: an arrow from each, drawn at once.",
    ),
  change: z
    .string()
    .optional()
    .describe(
      "start, again: what the team asked, in their words (kept with the versions). Call it before every change you build.",
    ),
  opens: page.optional(),
  doing: z
    .string()
    .max(80)
    .optional()
    .describe(
      "start: one short line in the team's language on what you are changing now, as they would say it: Putting the late orders first.",
    ),
  done: z
    .string()
    .max(80)
    .optional()
    .describe(
      "start: one short line on how it is once you are done, shown when you are: Late orders are first now.",
    ),
  realAi: z
    .boolean()
    .optional()
    .describe(
      "start: the real AI in this copy, only when how the AI behaves is what is being tried; say so in the talk. Made up otherwise, as email and payments are.",
    ),
  addresses: z
    .array(
      z.object({
        name: z
          .string()
          .min(1)
          .max(40)
          .describe("A plain name, in the team's words: Sold out."),
        opens: page,
        icon: z
          .enum(ADDRESS_ICONS)
          .optional()
          .describe(
            "A picture for it: day (ordinary), first (first visit), busy, empty, problem (something went wrong), late, person, many (lots of it).",
          ),
        about: z
          .string()
          .max(80)
          .optional()
          .describe("One line on what is in it: 9 orders at once."),
      }),
    )
    .max(8)
    .optional(),
  address: z
    .string()
    .optional()
    .describe("found: where it runs, http://127.0.0.1:5173."),
  tables: z.record(z.string().min(1), rows).optional(),
  signed_in: z.record(z.string(), z.string()).optional(),
  grows: z.array(z.string()).optional(),
  changes: z.array(worldChangeSchema).min(1).optional(),
};

type Args = z.infer<z.ZodObject<typeof input>>;

function needed<T>(value: T | undefined, what: string): T {
  if (!value) throw new Refused(`Give ${what}.`);
  return value;
}

export function startOf(args: Args): StartAsked {
  if (Boolean(args.card) === Boolean(args.title))
    throw new Refused(
      "Give a title for a new card, or the card to work on again: exactly one.",
    );
  return {
    ...(args.card ? { card: args.card } : {}),
    ...(args.title ? { title: args.title } : {}),
    ...(args.about ? { about: args.about } : {}),
    ...(args.basedOn ? { basedOn: args.basedOn } : {}),
    ...(args.opens ? { opens: args.opens } : {}),
    ...(args.change ? { change: args.change } : {}),
    ...(args.doing ? { doing: args.doing } : {}),
    ...(args.done ? { done: args.done } : {}),
    ...(args.realAi === undefined ? {} : { realAi: args.realAi }),
  };
}

export function addRunAppTool(server: McpServer, tool: RunApp): void {
  server.registerTool(
    "run_app",
    {
      description: [
        "Run the app: makes the change in a copy of the code and opens it on a card. You build it yourself, in your own turn, with Edit, Write and Bash in that copy only.",
        "It costs time and money, so start once the idea stands, and only what was talked about goes in.",
      ].join(" "),
      inputSchema: input,
    },
    (args) => toolAnswer(() => act(tool, args)),
  );
}

// What one call of the tool does, by its action.
function act(tool: RunApp, args: Args): Promise<string> {
  const card = () => needed(args.card, "the card");
  switch (args.action) {
    case "start":
      return tool.start(startOf(args));
    case "addresses":
      return Promise.resolve(
        tool.addresses(card(), needed(args.addresses, "the addresses")),
      );
    case "check":
      return tool.check(card());
    case "found":
      return Promise.resolve(
        tool.found(card(), needed(args.address, "the address")),
      );
    case "data":
      return Promise.resolve(tool.data(dataOf(args)));
  }
}

function dataOf(args: Args): DataAsked {
  return {
    ...(args.tables ? { tables: args.tables } : {}),
    ...(args.signed_in ? { signed_in: args.signed_in } : {}),
    ...(args.grows ? { grows: args.grows } : {}),
    ...(args.changes ? { changes: args.changes } : {}),
  };
}
