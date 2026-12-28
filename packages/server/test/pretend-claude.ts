// A pretend Claude Code for the tests of the coaches and the kobold: each
// turn calls the tools it is given over MCP, as the real one does, then
// answers.

import assert from "node:assert/strict";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Claude, RunOptions } from "@software-factory/core";

type Call = [string, Record<string, unknown>];

// "<name>" in an argument is the path set in `paths` by then. Calls given
// as a function are made when the turn comes (for what is known only then).
export function pretendClaude(
  turns: {
    calls: Call[] | (() => Call[]);
    reply: string;
    // What Claude Code reports doing before the calls ("Writing a.md").
    did?: string[];
  }[],
  // What the Expert answers each look, by its prompt (null: it cannot
  // run). Its looks take no turn: they come whenever it reads along.
  expert: (prompt: string) => string | null | Promise<string | null> = () =>
    '{"findings": []}',
) {
  const paths: Record<string, string> = {};
  const filled = (args: Record<string, unknown>) =>
    JSON.parse(
      JSON.stringify(args).replace(/<(\w+)>/g, (tag, name: string) =>
        // Any other <word> is left as written: a sketch's HTML has tags.
        name in paths ? JSON.stringify(paths[name]).slice(1, -1) : tag,
      ),
    ) as Record<string, unknown>;
  const seen: RunOptions[] = [];
  const answers: string[][] = [];
  const looks: RunOptions[] = [];
  const claude: Claude = {
    async run(options) {
      // As the real one (WarmClaude): every run is a conversation of its own.
      if (!options.session?.id)
        throw new Error("A warm conversation needs a session id.");
      if (options.instructions?.includes("# The Expert in the talk")) {
        looks.push(options);
        const text = await expert(options.prompt);
        return text === null
          ? { ok: false, text: "", error: "spawn claude ENOENT" }
          : { ok: true, text };
      }
      seen.push(options);
      const turn = turns[seen.length - 1];
      // A run past the last turn fails, as with no claude: how a test makes a
      // kobold's run fail.
      if (!turn) return { ok: false, text: "", error: "spawn claude ENOENT" };
      const mcp = options.mcp;
      const calls =
        typeof turn.calls === "function" ? turn.calls() : turn.calls;
      if (calls.length === 0 && !mcp) return { ok: true, text: turn.reply };
      assert.ok(mcp);
      const client = new Client({ name: "pretend", version: "1.0.0" });
      await client.connect(
        new StreamableHTTPClientTransport(new URL(mcp.url), {
          requestInit: { headers: mcp.headers },
        }),
      );
      for (const line of turn.did ?? []) options.onActivity(line);
      const said: string[] = [];
      for (const [name, args] of calls) {
        options.onActivity(`Using mcp__${mcp.name}__${name}`);
        const result = (await client.callTool({
          name,
          arguments: filled(args),
        })) as {
          content: { text: string }[];
        };
        said.push(result.content.map((c) => c.text).join(""));
      }
      await client.close();
      answers.push(said);
      // As Claude Code does: what it has written so far, then the whole.
      options.onText?.(turn.reply.slice(0, 5));
      options.onText?.(turn.reply);
      return { ok: true, text: turn.reply };
    },
  };
  return { claude, seen, looks, answers, paths };
}

// Each answer in turn; a line "Step N: …" before the diary is written as
// the reply goes, as Claude Code does.
export function standIn(answers: (string | null)[]) {
  const seen: RunOptions[] = [];
  const claude: Claude = {
    run: (options) => {
      seen.push(options);
      const text = answers[seen.length - 1];
      if (text) for (const line of text.split("\n")) options.onText?.(line);
      return Promise.resolve(
        text === null || text === undefined
          ? { ok: false, text: "", error: "spawn claude ENOENT" }
          : { ok: true, text },
      );
    },
  };
  return { claude, seen };
}
