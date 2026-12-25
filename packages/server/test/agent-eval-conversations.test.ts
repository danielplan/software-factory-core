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

test("exploration evidence checks the persisted plan across the two user turns", async () => {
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
      }
      await withTools(options, async (client) => {
        const args = options.session?.resume
          ? {
              find: "Group by status.",
              text: trial === 2 ? "Group by status." : "Group by owner.",
            }
          : {
              part: "does",
              text: "Group by status. Keep CSV export. Keep the text filter.",
            };
        const result = await client.callTool({
          name: "plan",
          arguments: args,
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
