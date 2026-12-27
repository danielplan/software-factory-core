import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { Codex } from "../src/agents/codex.ts";

test("Codex streams a reply through the local app-server and keeps its thread", async () => {
  const home = mkdtempSync(join(tmpdir(), "codex-home-"));
  process.env.SOFTWARE_FACTORY_HOME = home;
  const executable = join(home, "codex-fake");
  const requests = join(home, "requests.jsonl");
  const argsFile = join(home, "args.json");
  writeFileSync(
    executable,
    `#!/usr/bin/env node
const readline = require("node:readline");
const lines = readline.createInterface({ input: process.stdin });
require("node:fs").writeFileSync(${JSON.stringify(argsFile)}, JSON.stringify(process.argv.slice(2)));
lines.on("line", (line) => {
  const message = JSON.parse(line);
  require("node:fs").appendFileSync(${JSON.stringify(requests)}, line + "\\n");
  if (message.method === "initialize") {
    process.stdout.write(JSON.stringify({ id: message.id, result: {} }) + "\\n");
  } else if (message.method === "thread/start") {
    process.stdout.write(JSON.stringify({ id: message.id, result: { thread: { id: "thread-one" } } }) + "\\n");
  } else if (message.method === "turn/start") {
    process.stdout.write(JSON.stringify({ id: message.id, result: { turn: { id: "turn-one", status: "inProgress" } } }) + "\\n");
    for (const type of ["agentMessage", "commandExecution"])
      process.stdout.write(JSON.stringify({ method: "item/started", params: { item: { type } } }) + "\\n");
    process.stdout.write(JSON.stringify({ method: "item/agentMessage/delta", params: { delta: "Codex answer" } }) + "\\n");
    process.stdout.write(JSON.stringify({ method: "turn/completed", params: { turn: { id: "turn-one", status: "completed" } } }) + "\\n");
  }
});
`,
    { mode: 0o700 },
  );
  const chunks: string[] = [];
  const activities: string[] = [];
  const result = await new Codex(executable).run({
    cwd: home,
    prompt: "Say hello",
    readOnly: true,
    session: { id: "factory-test-session", resume: false },
    onText: (text) => chunks.push(text),
    onActivity: (line) => activities.push(line),
  });
  assert.deepEqual(result, {
    ok: true,
    text: "Codex answer",
    session: "thread-one",
  });
  assert.deepEqual(chunks, ["Codex answer"]);
  assert.deepEqual(activities, ["Running a command"]);

  const edits = join(home, "edits");
  mkdirSync(edits);
  const fixtureHome = join(edits, ".factory-home");
  const restricted = await new Codex(executable).run({
    cwd: home,
    prompt: "Say hello",
    readOnly: true,
    editFolder: edits,
    env: { SOFTWARE_FACTORY_HOME: fixtureHome },
    session: { id: "fixture-test-session", resume: false },
    onActivity: () => undefined,
  });
  assert.equal(restricted.ok, true);
  for (const root of [home, fixtureHome]) {
    const sessions = join(root, "general", "settings", "codex-sessions");
    assert.equal(readdirSync(sessions).length, 1);
  }
  const builder = await new Codex(executable).run({
    cwd: home,
    prompt: "Say hello",
    readOnly: false,
    codexFullAccess: true,
    mcp: {
      name: "finish",
      url: "http://127.0.0.1:1/mcp",
      headers: { Authorization: "Bearer one" },
    },
    onActivity: () => undefined,
  });
  assert.equal(builder.ok, true);
  // The name is bare: Codex takes quotes in a `--config` key as part of it,
  // and then offers none of the server's tools.
  const args = JSON.parse(readFileSync(argsFile, "utf8")) as string[];
  assert.equal(
    args.at(-1),
    'mcp_servers.finish = { url = "http://127.0.0.1:1/mcp", http_headers = { "Authorization" = "Bearer one" }, enabled = true, tool_timeout_sec = 660, default_tools_approval_mode = "approve" }',
  );
  const messages = readFileSync(requests, "utf8")
    .trim()
    .split("\n")
    .map(
      (line) =>
        JSON.parse(line) as { method: string; params: Record<string, unknown> },
    );
  const starts = messages.filter(
    (message) => message.method === "thread/start",
  );
  const turns = messages.filter((message) => message.method === "turn/start");
  const capabilities = messages
    .filter((message) => message.method === "initialize")
    .map((message) => message.params.capabilities);
  assert.deepEqual(capabilities, [
    undefined,
    { experimentalApi: true },
    undefined,
  ]);
  assert.equal(starts[2]?.params.sandbox, "danger-full-access");
  assert.deepEqual(turns[2]?.params.sandboxPolicy, {
    type: "dangerFullAccess",
  });
  assert.equal(starts[0]?.params.sandbox, "read-only");
  assert.deepEqual(turns[0]?.params.sandboxPolicy, {
    type: "readOnly",
    access: { type: "fullAccess" },
  });
  assert.equal(starts[1]?.params.sandbox, undefined);
  assert.equal(turns[1]?.params.sandboxPolicy, undefined);
  assert.equal(starts[1]?.params.permissions, "factory-restricted");
  assert.equal(turns[1]?.params.permissions, "factory-restricted");
  assert.deepEqual(starts[1].params.config, {
    permissions: {
      "factory-restricted": {
        filesystem: {
          ":minimal": "read",
          // Codex's own program, by its real path.
          [realpathSync(home)]: "read",
          [home]: "read",
          [edits]: "write",
        },
        network: { enabled: false },
      },
    },
  });
});

test("Codex holds a picture back with the factory's own hook, trusted for this session", async () => {
  const home = mkdtempSync(join(tmpdir(), "codex-hook-"));
  const executable = join(home, "codex-fake");
  const requests = join(home, "requests.jsonl");
  writeFileSync(
    executable,
    `#!/usr/bin/env node
const readline = require("node:readline");
const hook = process.argv.find((arg) => arg.startsWith("hooks.PreToolUse="));
const command = JSON.parse(hook.match(/command = ("(?:\\\\.|[^"])*")/)[1]);
const say = (message) => process.stdout.write(JSON.stringify(message) + "\\n");
readline.createInterface({ input: process.stdin }).on("line", (line) => {
  const { id, method } = JSON.parse(line);
  require("node:fs").appendFileSync(${JSON.stringify(requests)}, line + "\\n");
  if (method === "initialize") say({ id, result: {} });
  if (method === "hooks/list") say({ id, result: { data: [{ hooks: [
    { key: "theirs", command, source: "project", currentHash: "no" },
    { key: "ours", command, source: "sessionFlags", currentHash: "yes" },
  ] }] } });
  if (method === "thread/start") say({ id, result: { thread: { id: "one" } } });
  if (method === "turn/start") {
    say({ id, result: { turn: { id: "turn" } } });
    say({ method: "turn/completed", params: { turn: { status: "completed" } } });
  }
});
`,
    { mode: 0o700 },
  );
  const result = await new Codex(executable).run({
    cwd: home,
    prompt: "Look",
    readOnly: false,
    mcp: {
      name: "browser",
      url: "http://127.0.0.1:1/mcp",
      headers: {},
      pictureHold: "http://127.0.0.1:1/hold-picture",
    },
    onActivity: () => undefined,
  });
  assert.equal(result.ok, true);
  const started = readFileSync(requests, "utf8")
    .trim()
    .split("\n")
    .map(
      (line) =>
        JSON.parse(line) as { method: string; params: { config?: unknown } },
    )
    .find((one) => one.method === "thread/start");
  assert.deepEqual(started?.params.config, {
    "hooks.state": { ours: { trusted_hash: "yes" } },
  });
});
