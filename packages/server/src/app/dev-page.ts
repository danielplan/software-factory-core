// The page served from its sources, for a prototype: Vite runs inside the
// server (middleware mode) on the server's own port, so a prototype is one
// process at one address (the page, its hot reload and the API), not a
// server and a second program proxying to it. A change to a file of the
// page shows within a second, as before. Only a prototype asks for it
// (KOBBLE_DEV_PAGE=<the page's folder>, set by its start command); Vite is
// loaded then, never in a Kobble that runs.

import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { join } from "node:path";

type PageHandler = (
  incoming: IncomingMessage,
  response: ServerResponse,
) => void;

export type DevPage = { handle: PageHandler; close: () => Promise<void> };

export async function devPageOf(
  folder: string,
  server: Server,
): Promise<DevPage> {
  const { createServer } = await import("vite");
  const vite = await createServer({
    configFile: join(folder, "vite.config.ts"),
    root: folder,
    appType: "spa",
    // Its hot reload goes over the server's own port.
    server: { middlewareMode: true, hmr: { server } },
  });
  return {
    handle: (incoming, response) => {
      vite.middlewares(incoming, response);
    },
    // Its watcher and its build service end with the server: without it the
    // server never finishes stopping, and a restart waits for ever.
    close: () => vite.close(),
  };
}
