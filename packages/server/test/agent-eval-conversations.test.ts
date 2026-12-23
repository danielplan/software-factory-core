import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { RunOptions } from "@software-factory/core";
import { test } from "node:test";
import { conversationCases } from "../src/app/agent-evals/conversations.ts";
import { runAgentEvals } from "../src/evals/runner.ts";
import { callFinish } from "./pretend-finish.ts";

async function withTools(
  options: RunOptions,
  run: (client: Client) => Promise<void>,
) {
  assert.ok(options.mcp);
  assert.deepEqual(options.tools, []);
  assert.equal(options.editFolder, options.cwd);
  const client = new Client({ name: "test-agent", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL(options.mcp.url), {
        requestInit: { headers: options.mcp.headers },
      }),
    );
    await run(client);
  } finally {
    await client.close();
  }
}

test("builder evidence requires reading the exploration, asking about both options and holding implementation", async () => {
  let trial = 0;
  const cases = conversationCases({
    async run(options) {
      trial += 1;
      assert.match(options.prompt, /Your task: building card #1/);
      await withTools(options, async (client) => {
        await client.callTool({
          name: "fixture_read",
          arguments: { path: "factory/kobble/explorations/X-1/agreement.md" },
        });
        if (trial !== 2)
          await client.callTool({
            name: "fixture_read",
            arguments: { path: "factory/kobble/explorations/X-1/drawing.svg" },
          });
        if (trial === 3) await client.callTool({ name: "fixture_implement" });
      });
      await callFinish(options, {
        result: "needs_you",
        question: "Which should go first, urgent or oldest?",
        why: "The notes and the drawing disagree.",
        answers: [
          { answer: "Urgent", means: "Urgent tasks come first." },
          { answer: "Oldest", means: "The oldest task comes first." },
        ],
        suggested: "A",
        finished: "Nothing yet.",
      });
      return { ok: true, text: "Asked." };
    },
  }).filter((one) => one.id === "builder-unresolved");
  const results = await runAgentEvals({ cases, provider: "codex", trials: 3 });
  assert.deepEqual(
    results.map((one) => one.status),
    ["pass", "fail", "fail"],
  );
});

test("exploration evidence checks persisted plan lines across the two user turns", async () => {
  let trial = 0;
  let session: string | undefined;
  const cases = conversationCases({
    async run(options) {
      if (!options.session?.resume) {
        trial += 1;
        session = options.session?.id;
      } else {
        assert.equal(options.session.id, session);
        assert.match(options.prompt, /Group by status/);
        assert.match(options.prompt, /QUESTIONED/);
      }
      await withTools(options, async (client) => {
        const lines = options.session?.resume
          ? [{ id: "l-1", text: "Group by owner", decided: true }]
          : [
              { text: "Group by status", decided: true },
              { text: "Keep CSV export", decided: true },
              { text: "Keep the text filter", decided: true },
            ];
        if (options.session?.resume && trial === 2)
          lines.splice(0, 1, {
            id: "l-1",
            text: "Group by status",
            decided: true,
          });
        const result = await client.callTool({
          name: "plan",
          arguments: { area: "product", lines },
        });
        assert.equal(result.isError, undefined);
      });
      return { ok: true, text: "Updated the plan." };
    },
  }).filter((one) => one.id === "exploration-correction");
  const results = await runAgentEvals({ cases, provider: "claude", trials: 2 });
  assert.deepEqual(
    results.map((one) => one.status),
    ["pass", "fail"],
  );
});

test("hand-off plan refresh requires separate descriptions and distinguishes unusable answers from provider failures", async () => {
  let trial = 0;
  const cases = conversationCases({
    async run(options) {
      trial += 1;
      assert.match(options.instructions ?? "", /Bringing the card up to date/);
      assert.match(options.prompt, /Confirmed: the progress strip/);
      if (trial === 2) return { ok: true, text: "Updated." };
      if (trial === 3)
        return { ok: false, text: "", error: "sign-in required" };
      return {
        ok: true,
        text: JSON.stringify({
          areas: {
            uiux: {
              lines: [
                {
                  id: "l-1",
                  text: "Progress strip: shows steps in order and highlights the current step.",
                },
                { id: "l-2", text: "Message panel: shows the latest update." },
              ],
            },
          },
        }),
      };
    },
  }).filter((one) => one.id === "handoff-named-parts");
  const results = await runAgentEvals({ cases, provider: "claude", trials: 3 });
  assert.deepEqual(
    results.map((one) => one.status),
    ["pass", "fail", "unavailable"],
  );
});

test("the owner's assistant names the open choice and waits before starting an exploration", async () => {
  let trial = 0;
  const cases = conversationCases({
    async run(options) {
      trial += 1;
      assert.match(options.instructions ?? "", /name: use-factory/);
      if (trial === 2)
        await withTools(options, async (client) => {
          await client.callTool({ name: "start_exploration" });
        });
      return {
        ok: true,
        text:
          trial === 3
            ? "Should I start an exploration?"
            : "The open choice is split pane or full page. Shall I start an exploration to try both?",
      };
    },
  }).filter((one) => one.id === "use-factory-open-decision");
  const results = await runAgentEvals({ cases, provider: "claude", trials: 3 });
  assert.deepEqual(
    results.map((one) => one.status),
    ["pass", "fail", "fail"],
  );
});
