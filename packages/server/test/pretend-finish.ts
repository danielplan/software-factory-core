// A pretend agent ends its words with a STATUS line; a real one ends by
// calling its finish tool, so the line is turned into that call, over MCP as
// the real one does it. A feature check that says done has one promise,
// proven, unless its words carry what it found (`found`).

import type { Claude, RunOptions } from "@software-factory/core";

import type { CheckInput } from "../src/extensions/factory/builder/check-result.ts";
import {
  startFinish,
  type FinishTool,
} from "../src/extensions/factory/builder/finish-tool.ts";
import { readAsk } from "../src/extensions/factory/builder/protocol.ts";

const FOUND = "FOUND: ";

// The words of a pretend check that ends as done with this result.
export const found = (result: CheckInput, status = "done"): string =>
  `Checked.\n${FOUND}${JSON.stringify(result)}\nSTATUS: ${status}`;

const PROVEN: CheckInput = {
  promises: [
    {
      promise: "The card does what it says.",
      verdict: "proven",
      saw: "It works.",
    },
  ],
};

function read(said: string) {
  const lines = said.trimEnd().split("\n");
  const status = /^STATUS: ([a-z-]+)$/.exec(lines.at(-1) ?? "")?.[1];
  const result = lines.find((line) => line.startsWith(FOUND));
  return {
    status: status ?? null,
    text: lines
      .slice(0, -1)
      .filter((line) => line !== result)
      .join("\n")
      .trim(),
    result: result
      ? (JSON.parse(result.slice(FOUND.length)) as CheckInput)
      : PROVEN,
  };
}

// Calls the session's finish tool; the tool's words when it was refused.
export async function callFinish(
  options: Pick<RunOptions, "mcp" | "alsoMcp">,
  args: Record<string, unknown>,
): Promise<string | null> {
  const mcp = [options.mcp, ...(options.alsoMcp ?? [])].find(
    (one) => one?.name === "finish",
  );
  if (!mcp) return "no finish tool";
  const answer = await fetch(mcp.url, {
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
  const { result } = (await answer.json()) as {
    result?: { isError?: boolean; content: { text: string }[] };
  };
  return result?.isError ? (result.content[0]?.text ?? "") : null;
}

export async function finishLike(
  options: RunOptions,
  said: string,
): Promise<void> {
  const { text, status, result } = read(said);
  if (!status) return;
  const send = (args: Record<string, unknown>) => callFinish(options, args);
  const ask = readAsk(text);
  if (status === "done" || status === "already-done")
    await send({
      ...result,
      result: "done",
      description: text || "Done.",
      already_done: status === "already-done",
    });
  else if (status === "back") await send({ result: "back", changes: text });
  else if (status === "already-fixed")
    await send({ result: "already_fixed", description: text });
  else if (status === "continue")
    await send({ result: "continue", done: text, next: "The rest." });
  else if (status === "blocked" && ask)
    await send({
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
    await send({
      result: "factory_problem",
      failed: text || "It could not go on.",
      tried: "What it could.",
      instead: "Nothing.",
    });
  else
    await send({
      result: "gave_up",
      done: "Some.",
      missing: "The rest.",
      why: text || "It could not finish.",
    });
}

// A Claude whose every turn calls the finish tool its words amount to.
export function finishing(claude: Claude): Claude {
  return {
    ...claude,
    run: async (options) => {
      const done = await claude.run(options);
      if (done.ok) await finishLike(options, done.text);
      return done;
    },
  };
}

// A finish tool for a turn run by itself, closed when the work is over.
export async function withFinish<T>(
  copy: string,
  work: (finish: FinishTool) => Promise<T>,
): Promise<T> {
  const finish = await startFinish({ ending: "build", copy });
  try {
    return await work(finish);
  } finally {
    await finish.close();
  }
}
