// Sprocket's tools, served over MCP like the other kobolds': its own are
// taking the person to a place in Kobble (go_to), reading how the factory is
// doing (factory_health) and pressing Kobble's own buttons for the team (the
// parts, the updates: support-buttons.ts); everything else comes from the
// installed extensions' plugs (support-plug.ts), and leaves with them. Only
// its own Claude Code has the token.

import type { IncomingMessage, ServerResponse } from "node:http";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { COACH_HEADER } from "../coach/setup-tools.ts";
import { answerMcp, toolAnswer } from "../mcp.ts";
import { Refused } from "../refused.ts";
import { type Button, button, type Press } from "./support-buttons.ts";
import { healthOf } from "./support-health.ts";
import { sendToKobble } from "./support-kobble.ts";
import { plugInto, type SupportPlug } from "./support-plug.ts";
import type { Shown } from "./support-shown.ts";

export type SupportTools = {
  token: string;
  // The plugs of the extensions installed now.
  plugs: SupportPlug[];
  // Takes the person to a place in Kobble (/explore/X-3).
  go: (to: string) => void;
  // Brings an exploration into Sprocket's window: the person plans it there
  // with Doodle.
  join: (exploration: string) => void;
  // Presses a route of the server's, as the page's button does.
  press: Press;
  // Something worth a card under its answer was done (support-shown.ts).
  shown: (shown: Shown) => void;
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
// extension brings), or something open in it (/planning/X-3).
export function placeIn(to: string, pages: string[]): string {
  const place = to.trim();
  const page = /^\/([a-z-]+)(\/[\w.~%/-]*)?$/.exec(place)?.[1];
  if (!page || ![...OWN_PAGES, ...pages].includes(page))
    throw new Refused(
      `“${to}” is not a place in Kobble now: say a page that is there, like /home or /settings, or /planning/<id> while Planning is installed.`,
    );
  return place;
}

function serverFor(on: SupportTools): McpServer {
  const server = new McpServer({ name: "support", version: "1.0.0" });
  const pages = on.plugs.flatMap((plug) => plug.pages);
  const listed = [...SHOWN_PAGES, ...pages]
    .map((page) => "/" + page)
    .join(", ");
  server.registerTool(
    "go_to",
    {
      description: `Takes the person to a place in Kobble: a page (${listed}) or something open in it (/planning/X-3, /testing/persona/ana).`,
      inputSchema: {
        place: z
          .string()
          .describe("The address, with its / first: /settings, /planning/X-3."),
      },
    },
    (args) =>
      toolAnswer(() => {
        const place = placeIn(args.place, pages);
        on.go(place);
        return `Moved. They are now at ${place}.`;
      }),
  );
  server.registerTool(
    "factory_health",
    {
      description:
        "How the factory is doing: the Kobble it runs against the one installed, its parts and their problems, the board, the builder, stuck cards, questions waiting, updates. Read only: call it first when something seems stuck or broken.",
    },
    () => toolAnswer(() => healthOf(on.press)),
  );
  plugInto(server, [...on.plugs, ownButtons(on.press)], on);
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

const part = z
  .string()
  .min(1)
  .describe("The part's id, as factory_health lists it.");
const partPath = (verb: string) => (args: { part: string }) =>
  `/api/parts/${encodeURIComponent(args.part)}/${verb}`;

// Kobble's own buttons: the product's parts (System) and the updates
// (the sidebar, Settings › Updates).
export const OWN_BUTTONS: Button[] = [
  button({
    name: "restart_part",
    description: "Starts a part of the product again (System › Restart).",
    route: "POST /api/parts/restart",
    input: { part },
    body: () => null,
    path: partPath("restart"),
    asks: false,
    did: (_answer, args) => `Starting ${args.part} again.`,
  }),
  button({
    name: "start_part",
    description:
      "Starts a part of the product that is stopped (System › Start).",
    route: "POST /api/parts/start",
    input: { part },
    body: () => null,
    path: partPath("start"),
    asks: false,
    did: (_answer, args) => `Starting ${args.part}.`,
  }),
  button({
    name: "stop_part",
    description: "Stops a part of the product (System › Stop).",
    route: "POST /api/parts/stop",
    input: { part },
    body: () => null,
    path: partPath("stop"),
    asks: true,
    did: (_answer, args) => `Stopped ${args.part}.`,
  }),
  button({
    name: "start_everything",
    description: "Starts every part of the product (System › Start all).",
    route: "POST /api/start-all",
    asks: false,
    did: () => "Starting every part.",
  }),
  button({
    name: "look_for_updates",
    description:
      "Looks for a new version of the product's code and of Kobble (Look for updates). When the factory runs an older Kobble than the one installed, it then starts again on the new one, once no kobold is at work.",
    route: "POST /api/updates/look",
    asks: false,
    did: () =>
      "Looked. factory_health says what it found, and whether an update waits.",
  }),
  button({
    name: "update_now",
    description:
      "Takes the update that waits (Update now): brings in the newest code, installs, and starts the running parts again.",
    route: "POST /api/updates/update",
    asks: true,
    did: (answer) => `Updating: ${JSON.stringify(answer)}`,
  }),
];

// Kobble's own buttons, and sending what is wrong with Kobble to its own
// repository (support-kobble.ts), plugged in as a plug of no extension:
// always there.
function ownButtons(press: Press): SupportPlug {
  return {
    extension: "kobble",
    pages: [],
    guide: "",
    handOffs: [sendToKobble(press)],
    buttons: OWN_BUTTONS,
  };
}
