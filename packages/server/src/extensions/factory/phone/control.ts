// The control of the phone is not ours: mobile-mcp, run over its standard
// input and output, fetched by npx once and kept, as the browser is. The
// try-out found it as reliable as Maestro's server and twice as fast. It
// reports nothing about its use.

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  getDefaultEnvironment,
  StdioClientTransport,
} from "@modelcontextprotocol/sdk/client/stdio.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { resolveCommand } from "@software-factory/launcher";

import { NPX } from "../../../programs.ts";

export const MOBILE_MCP = "@mobilenext/mobile-mcp@1.0.24";
const CALL_MS = 2 * 60_000;

export type Control = {
  call: (
    tool: string,
    args: Record<string, unknown>,
  ) => Promise<CallToolResult>;
  close: () => Promise<void>;
};

export async function mobileControl(sdk: string): Promise<Control> {
  const { file, args } = resolveCommand([NPX, "--yes", MOBILE_MCP]);
  const client = new Client({ name: "kobble", version: "1.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: file,
      args,
      env: {
        ...getDefaultEnvironment(),
        ANDROID_HOME: sdk,
        MOBILEMCP_DISABLE_TELEMETRY: "1",
      },
      stderr: "ignore",
    }),
    { timeout: CALL_MS },
  );
  return {
    call: async (name, args_) =>
      (await client.callTool({ name, arguments: args_ }, undefined, {
        timeout: CALL_MS,
      })) as CallToolResult,
    close: () => client.close(),
  };
}
