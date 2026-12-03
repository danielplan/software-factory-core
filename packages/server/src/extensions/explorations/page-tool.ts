// The kobold's tool for a web page on the board: a link card with the
// address and a line on what to look at there. Its page is read and
// photographed in the background (web-pages.ts), as a person's link is;
// the card is on the board at once.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Thing } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { inGroup } from "./board-groups.ts";
import { linked, newId, withThing } from "./board-things.ts";
import { FROM } from "./from-input.ts";
import { type PageDealings, readPage, siteOf } from "./web-pages.ts";

export type PageAsked = {
  url: string;
  lookFor: string;
  from?: string;
  label?: string;
  group?: string;
};

export function addPage(
  on: PageDealings,
  id: string,
  asked: PageAsked,
): string {
  const url = new URL(asked.url).href;
  const board = on.store.board(id);
  const site = siteOf(url);
  const thing: Thing = inGroup(
    {
      id: newId(board, "link"),
      kind: "link",
      agreed: false,
      place: null,
      by: "kobold",
      url,
      title: site,
      site,
      lookFor: asked.lookFor.trim().slice(0, 200),
    },
    asked.group,
  );
  const from = board.things.some((one) => one.id === asked.from)
    ? asked.from
    : undefined;
  const added = withThing(board, thing);
  on.store.saveBoard(
    id,
    from ? linked(added, from, thing.id, asked.label?.trim() ?? "") : added,
  );
  on.onChange();
  void readPage(on, id, thing.id);
  const arrow = from ? `, linked from ${from}` : "";
  return `Added ${thing.id}${arrow}. Its title and a photo of the page come in the background, in a minute at most.`;
}

export function addPageTool(
  server: McpServer,
  add: (asked: PageAsked) => string,
): void {
  server.registerTool(
    "add_web_page",
    {
      description:
        "A web page on the board: a card with its address that the team opens in a new tab, and a photo of the page as it looks on a computer, taken in the background. Use it when a real page shows what you talk about (a competitor's prices, a service's offer, a rule), once per page; only pages on the open web. Say in a line what to look at there.",
      inputSchema: {
        url: z
          .url({ protocol: /^https?$/ })
          .max(2000)
          .describe("The page's full address (https://…)."),
        lookFor: z
          .string()
          .min(1)
          .max(200)
          .describe(
            "What to look at there, in a short line (“the prices of the electric models”).",
          ),
        ...FROM,
      },
    },
    (args) => toolAnswer(() => add(args)),
  );
}
