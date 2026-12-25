// A pretend Sieve: in each round it calls the real tools over MCP, one
// write ticket for each thing it is told of, as the real agent would.

import assert from "node:assert/strict";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Claude, RunOptions } from "@software-factory/core";

export type Thing = {
  title: string;
  why?: string;
  signals: string[];
  type?: "bug" | "wish" | "feedback";
  topic?: string;
  card?: number | null;
  exploration?: string | null;
  joins?: string | null;
};

export type Call = [string, Record<string, unknown>];

// The write ticket call for one thing.
export function written(thing: Thing): Call {
  const type = thing.type ?? "feedback";
  return [
    "write_ticket",
    {
      ...(thing.joins
        ? { ticket: thing.joins }
        : {
            title: thing.title,
            text: `What should be true: ${thing.title}.`,
            group: thing.topic ?? "Other",
            type,
            way: type === "bug" ? "easy" : "open",
            question: thing.why ?? "which way?",
            ...(thing.card ? { card: thing.card } : {}),
            ...(thing.exploration ? { exploration: thing.exploration } : {}),
          }),
      signals: thing.signals,
    },
  ];
}

export const writes = (answer: string): Call[] =>
  (
    JSON.parse(answer.slice(answer.indexOf("{"))) as { things: Thing[] }
  ).things.map(written);

// Each round's calls in turn; null: the agent could not run.
export function sieving(rounds: (Call[] | null)[]) {
  const seen: RunOptions[] = [];
  const answers: string[][] = [];
  const claude: Claude = {
    async run(options) {
      seen.push(options);
      const calls = rounds[seen.length - 1];
      const { mcp } = options;
      if (!calls) return { ok: false, text: "", error: "spawn claude ENOENT" };
      assert.ok(mcp);
      const client = new Client({ name: "sieve", version: "1.0.0" });
      await client.connect(
        new StreamableHTTPClientTransport(new URL(mcp.url), {
          requestInit: { headers: mcp.headers },
        }),
      );
      const said: string[] = [];
      for (const [name, args] of calls) {
        const result = (await client.callTool({
          name,
          arguments: args,
        })) as { content: { text: string }[] };
        said.push(result.content.map((one) => one.text).join(""));
      }
      await client.close();
      answers.push(said);
      return { ok: true, text: "" };
    },
  };
  return { claude, seen, answers };
}
