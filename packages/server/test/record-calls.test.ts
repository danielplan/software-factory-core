import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { recordCall, toolCallIn } from "../src/record-calls.ts";

// What an agent sends is recorded only when FACTORY_RECORD names a folder.

const call = {
  jsonrpc: "2.0",
  method: "tools/call",
  params: { name: "draw", arguments: { kind: "html", title: "A" } },
};

test("a tool call is read out of an MCP request; nothing else is one", () => {
  assert.deepEqual(toolCallIn(call), {
    tool: "draw",
    arguments: { kind: "html", title: "A" },
  });
  assert.equal(toolCallIn({ method: "tools/list" }), null);
  assert.equal(toolCallIn(null), null);
});

test("calls are written to the folder when asked, and nowhere otherwise", () => {
  const folder = mkdtempSync(join(tmpdir(), "record-"));
  delete process.env.FACTORY_RECORD;
  recordCall(call, "/api/kobble/board-tools");
  assert.equal(existsSync(join(folder, "calls.jsonl")), false);
  process.env.FACTORY_RECORD = folder;
  try {
    recordCall(call, "/api/kobble/board-tools");
    recordCall({ method: "tools/list" }, "/api/kobble/board-tools");
  } finally {
    delete process.env.FACTORY_RECORD;
  }
  const lines = readFileSync(join(folder, "calls.jsonl"), "utf8")
    .trim()
    .split("\n");
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0] ?? "") as object, {
    at: (JSON.parse(lines[0] ?? "") as { at: string }).at,
    agent: "/api/kobble/board-tools",
    tool: "draw",
    arguments: { kind: "html", title: "A" },
  });
});
