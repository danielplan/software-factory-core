import assert from "node:assert/strict";
import { test } from "node:test";

import { claudeArgs } from "../src/index.ts";

const base = { cwd: "/copy", prompt: "", onActivity: () => {} };

type Servers = Record<string, { alwaysLoad?: boolean }>;

function serversOf(args: string[]): Servers {
  const json = args[args.indexOf("--mcp-config") + 1] ?? "{}";
  return (JSON.parse(json) as { mcpServers: Servers }).mcpServers;
}

// Claude Code keeps an MCP server's tools behind its tool search, and the
// agent's first calls to them named the wrong arguments (#441): a server
// that asks for it has its tools, with their input rules, in the prompt
// from the start; the others stay as they were.
test("a server marked alwaysLoad has its tools loaded from the start", () => {
  const servers = serversOf(
    claudeArgs({
      ...base,
      readOnly: false,
      mcp: {
        name: "browser",
        url: "http://127.0.0.1:1/mcp",
        headers: {},
        alwaysLoad: true,
      },
      alsoMcp: [{ name: "board", url: "http://127.0.0.1:2/mcp", headers: {} }],
    }),
  );
  assert.equal(servers.browser?.alwaysLoad, true);
  assert.ok(servers.board);
  assert.equal("alwaysLoad" in (servers.board ?? {}), false);
});
