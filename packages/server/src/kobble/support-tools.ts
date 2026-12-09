// Sprocket's tools, served over MCP like the other kobolds': its own is
// taking the person to a place in Kobble (go_to); everything else comes
// from the installed extensions' plugs (support-plug.ts), and leaves with
// them. Only its own Claude Code has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../coach/setup-tools.ts";
import { answerMcp, toolAnswer } from "../mcp.ts";
import { Refused } from "../refused.ts";
import { plugInto, type SupportPlug } from "./support-plug.ts";

export type SupportTools = {
  token: string;
  // The plugs of the extensions installed now.
  plugs: SupportPlug[];
  // Takes the person to a place in Kobble (#explore/X-3).
  go: (to: string) => void;
  // Brings an exploration into Sprocket's window: the person plans it there
  // with Doodle.
  join: (exploration: string) => void;
};

// Kobble's own pages, there whatever is installed: Home, System, the
// Marketplace, Settings, connecting a board, a team's own extension's page.
const OWN_PAGES = [
  "home",
  "system",
  "extensions",
  "settings",
  "connect",
  "team",
];
// The ones go_to names; connecting a board and a team's page are reached
// from them.
const SHOWN_PAGES = ["home", "system", "extensions", "settings"];

// A place in Kobble: one of its pages (Kobble's own, or one an installed
// extension brings), or something open in it (#explore/X-3).
export function placeIn(to: string, pages: string[]): string {
  const place = to.trim();
  const page = /^#([a-z-]+)(\/[\w.~%/-]*)?$/.exec(place)?.[1];
  if (!page || ![...OWN_PAGES, ...pages].includes(page))
    throw new Refused(
      `“${to}” is not a place in Kobble now: say a page that is there, like #home or #settings, or #explore/<id> while Explorations is installed.`,
    );
  return place;
}

function serverFor(on: SupportTools): McpServer {
  const server = new McpServer({ name: "support", version: "1.0.0" });
  const pages = on.plugs.flatMap((plug) => plug.pages);
  const listed = [...SHOWN_PAGES, ...pages]
    .map((page) => "#" + page)
    .join(", ");
  server.registerTool(
    "go_to",
    {
      description: `Takes the person to a place in Kobble: a page (${listed}) or something open in it (#explore/X-3, #personas/ana).`,
      inputSchema: { place: z.string().describe("The address, with its #.") },
    },
    (args) =>
      toolAnswer(() => {
        const place = placeIn(args.place, pages);
        on.go(place);
        return `Moved. They are now at ${place}.`;
      }),
  );
  plugInto(server, on.plugs, on.go, on.join);
  return server;
}

export async function answerSupportTools(
  incoming: IncomingMessage,
  response: ServerResponse,
  on: SupportTools,
  body: unknown,
): Promise<void> {
  if (incoming.headers[COACH_HEADER] !== on.token) {
    response.writeHead(403, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Only the support kobold." }));
    return;
  }
  await answerMcp(incoming, response, serverFor(on), body);
}
