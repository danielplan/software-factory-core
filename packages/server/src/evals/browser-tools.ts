import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { readBody } from "../http.ts";
import { browserMcp } from "../kobble/browser.ts";
import { fixtureFileCall, fixtureFileTools, SHOT } from "./checker-files.ts";

const BROWSER_TOOLS = new Set([
  "browser_navigate",
  "browser_snapshot",
  "browser_click",
  "browser_take_screenshot",
  "browser_console_messages",
  "browser_network_requests",
]);

export async function connectBrowser(url: string) {
  const client = new Client({ name: "kobble-eval", version: "1" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(url)));
    const listed = await client.listTools();
    const tools = listed.tools.filter((tool) => BROWSER_TOOLS.has(tool.name));
    if (tools.length !== BROWSER_TOOLS.size)
      throw new Error("Browser tools unavailable");
    return { client, tools };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export async function fixtureBrowser(
  browser: Awaited<ReturnType<typeof connectBrowser>>,
  page: string,
  directory: string,
) {
  const token = randomUUID();
  const events: string[] = [];
  const server = createServer((incoming, response) => {
    if (
      incoming.url !== "/mcp" ||
      incoming.headers.authorization !== `Bearer ${token}`
    ) {
      response.writeHead(404).end();
      return;
    }
    const mcp = toolServer(browser, page, directory, events);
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
  const url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/mcp`;
  return {
    mcp: { ...browserMcp(url), headers: { Authorization: `Bearer ${token}` } },
    events,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}

function toolServer(
  browser: Awaited<ReturnType<typeof connectBrowser>>,
  page: string,
  directory: string,
  events: string[],
) {
  const mcp = new McpServer(
    { name: "browser", version: "1" },
    { capabilities: { tools: {} } },
  );
  mcp.server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: [...browser.tools, ...fixtureFileTools],
  }));
  mcp.server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const { name, arguments: args = {} } = params;
    if (fixtureFileTools.some((tool) => tool.name === name))
      return fixtureFileCall(directory, name, args);
    if (
      !BROWSER_TOOLS.has(name) ||
      (name === "browser_navigate" && args.url !== page)
    )
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: "Use the fixture product and its browser tools.",
          },
        ],
      };
    const forwarded = { ...args };
    delete forwarded.filename;
    if (name === "browser_take_screenshot")
      forwarded.filename = join(directory, SHOT);
    const result = await browser.client.callTool(
      { name, arguments: forwarded },
      undefined,
      { timeout: 15_000 },
    );
    events.push(`${name} ${result.isError ? "failed" : "completed"}`);
    return result;
  });
  return mcp;
}
