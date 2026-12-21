// A small MCP server over HTTP on this computer only (loopback, its own
// port and token), for tools one agent's session needs while it runs: the
// builder's finish, an eval's fixtures. `close` stops it.

import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readBody } from "./http.ts";

export async function localMcp(name: string, tools: () => McpServer) {
  const token = randomUUID();
  const server = createServer((incoming, response) => {
    if (
      incoming.url !== "/mcp" ||
      incoming.headers.authorization !== `Bearer ${token}`
    ) {
      response.writeHead(404).end();
      return;
    }
    const mcp = tools();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    response.on("close", () => void mcp.close());
    void (async () => {
      const body = await readBody(incoming);
      await mcp.connect(transport);
      await transport.handleRequest(incoming, response, body);
    })().catch(() => response.destroy());
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    mcp: {
      name,
      url: `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/mcp`,
      headers: { Authorization: `Bearer ${token}` },
      alwaysLoad: true,
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}
