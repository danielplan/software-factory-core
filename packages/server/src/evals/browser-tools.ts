import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { join } from "node:path";
import { playwrightBrowser } from "../kobble/browser.ts";
import { fixtureFileCall, fixtureFileTools, SHOT } from "./checker-files.ts";
import { fixtureMcp } from "./fixture-mcp.ts";

const BROWSER_TOOLS = new Set([
  "browser_navigate",
  "browser_snapshot",
  "browser_click",
  "browser_take_screenshot",
  "browser_console_messages",
  "browser_network_requests",
]);

async function connectBrowser(url: string) {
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

async function fixtureBrowser(
  browser: Awaited<ReturnType<typeof connectBrowser>>,
  page: string,
  directory: string,
  shots: readonly string[],
) {
  const events: string[] = [];
  const fixture = await fixtureMcp("browser", () =>
    toolServer(browser, page, directory, events, shots),
  );
  return { ...fixture, events };
}

export async function withEvalBrowser<T>(
  directory: string,
  page: string,
  run: (fixture: Awaited<ReturnType<typeof fixtureBrowser>>) => Promise<T>,
  shots: readonly string[] = [SHOT],
): Promise<T> {
  const browser = await playwrightBrowser({ saveIn: directory });
  try {
    const connected = await connectBrowser(browser.url);
    try {
      const fixture = await fixtureBrowser(connected, page, directory, shots);
      try {
        return await run(fixture);
      } finally {
        await fixture.close();
      }
    } finally {
      await connected.client.close();
    }
  } finally {
    browser.close();
  }
}

function toolServer(
  browser: Awaited<ReturnType<typeof connectBrowser>>,
  page: string,
  directory: string,
  events: string[],
  shots: readonly string[],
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
    const shot =
      name === "browser_take_screenshot"
        ? (shots.find(
            (one) =>
              args.filename === one || args.filename === join(directory, one),
          ) ?? shots[0])
        : undefined;
    if (shot) forwarded.filename = join(directory, shot);
    const result = await browser.client.callTool(
      { name, arguments: forwarded },
      undefined,
      { timeout: 15_000 },
    );
    events.push(`${name} ${result.isError ? "failed" : "completed"}`);
    if (shot && !result.isError) events.push(`Saved ${shot}`);
    return result;
  });
  return mcp;
}
