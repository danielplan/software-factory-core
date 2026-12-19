import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { Codex } from "../src/agents/codex.ts";

test("Codex streams a reply through the local app-server and keeps its thread", async () => {
  const home = mkdtempSync(join(tmpdir(), "codex-home-"));
  process.env.SOFTWARE_FACTORY_HOME = home;
  const executable = join(home, "codex-fake");
  writeFileSync(
    executable,
    `#!/usr/bin/env node
const assert = require("node:assert/strict");
const readline = require("node:readline");
const args = process.argv.slice(2);
const servers = args.find((arg) => arg.startsWith("mcp_servers={"));
assert.ok(servers);
assert.ok(servers.includes('"browser" = { url = "http://127.0.0.1:1/mcp", http_headers = {  }, enabled = true, default_tools_approval_mode = "approve" }'));
assert.ok(servers.includes('"board" = { url = "http://127.0.0.1:2/mcp", http_headers = {  }, enabled = true }'));

const lines = readline.createInterface({ input: process.stdin });
lines.on("line", (line) => {
  const message = JSON.parse(line);
  if (message.method === "initialize") {
    process.stdout.write(JSON.stringify({ id: message.id, result: {} }) + "\\n");
  } else if (message.method === "thread/start") {
    process.stdout.write(JSON.stringify({ id: message.id, result: { thread: { id: "thread-one" } } }) + "\\n");
  } else if (message.method === "turn/start") {
    assert.match(message.params.input[0].text, /Read, tools from the browser MCP server, tools from the board MCP server/);
    process.stdout.write(JSON.stringify({ id: message.id, result: { turn: { id: "turn-one", status: "inProgress" } } }) + "\\n");
    process.stdout.write(JSON.stringify({ method: "item/agentMessage/delta", params: { delta: "Codex answer" } }) + "\\n");
    process.stdout.write(JSON.stringify({ method: "turn/completed", params: { turn: { id: "turn-one", status: "completed" } } }) + "\\n");
  }
});
`,
    { mode: 0o700 },
  );
  const chunks: string[] = [];
  const result = await new Codex(executable).run({
    cwd: home,
    prompt: "Say hello",
    readOnly: true,
    tools: ["Read"],
    mcp: {
      name: "browser",
      url: "http://127.0.0.1:1/mcp",
      headers: {},
      approveTools: true,
    },
    alsoMcp: [{ name: "board", url: "http://127.0.0.1:2/mcp", headers: {} }],
    session: { id: "factory-test-session", resume: false },
    onText: (text) => chunks.push(text),
    onActivity: () => undefined,
  });
  assert.deepEqual(result, {
    ok: true,
    text: "Codex answer",
    session: "thread-one",
  });
  assert.deepEqual(chunks, ["Codex answer"]);
});
