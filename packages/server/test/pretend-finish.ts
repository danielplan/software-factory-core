// A pretend builder ends its words with a STATUS line; a build session ends
// by calling its finish tool, so the line is turned into that call, over
// MCP as the real one does it, when the session has the tool.

import type { RunOptions } from "@software-factory/core";

import {
  readAsk,
  readStatusLine,
} from "../src/extensions/factory/builder/protocol.ts";

const send = async (
  options: RunOptions,
  args: Record<string, unknown>,
): Promise<void> => {
  const mcp = [options.mcp, ...(options.alsoMcp ?? [])].find(
    (one) => one?.name === "finish",
  );
  if (!mcp) return;
  await fetch(mcp.url, {
    method: "POST",
    headers: {
      ...mcp.headers,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "finish", arguments: args },
    }),
  });
};

export async function finishLike(
  options: RunOptions,
  said: string,
): Promise<void> {
  const { text, status } = readStatusLine(said);
  if (!status) return;
  const ask = readAsk(text);
  if (status === "done" || status === "already-done")
    await send(options, {
      result: "done",
      description: text,
      already_done: status === "already-done",
    });
  else if (status === "continue")
    await send(options, { result: "continue", done: text, next: "The rest." });
  else if (status === "blocked" && ask)
    await send(options, {
      result: "needs_you",
      question: ask.question,
      why: ask.where || "Only the owner can decide.",
      answers:
        ask.answers.length >= 2
          ? ask.answers
          : [
              { answer: "Granted", means: "It goes on with it." },
              { answer: "Not now", means: "It stays stopped." },
            ],
      suggested: ask.suggested ?? ask.answers[0]?.key ?? "A",
      finished: "What was asked.",
    });
  else if (status === "blocked" || status === "setup")
    await send(options, {
      result: "factory_problem",
      failed: text || "It could not go on.",
      tried: "What it could.",
      instead: "Nothing.",
    });
  else
    await send(options, {
      result: "gave_up",
      done: "Some.",
      missing: "The rest.",
      why: text || "It could not finish.",
    });
}

// A turn that says this and calls the finish tool it amounts to.
export async function finished(options: RunOptions, said: string) {
  await finishLike(options, said);
  return { ok: true, text: said };
}
