// A pretend agent ends its words with a STATUS line; a real one ends by
// calling the factory's tools, so the line is turned into those calls, over
// MCP as the real one does it. A Try it that says done has one line, ticked,
// unless its words carry what it found (`found`).

import type { Claude, RunOptions } from "@software-factory/core";

import { readAsk } from "../src/extensions/factory/builder/protocol.ts";
import {
  startStepTools,
  type StepKind,
  type StepTools,
} from "../src/extensions/factory/builder/step-tools.ts";
import { type Found, linesOf, proven } from "./check-stage.ts";

const FOUND = "FOUND: ";
// With "needs you": the sentence for the person.
export const DECIDE = "DECIDE: ";

// The words of a pretend Try it that found this, ending as said.
export const found = (result: Found, status = "done"): string =>
  `Checked.\n${FOUND}${JSON.stringify(result)}\nSTATUS: ${status}`;

const PROVEN: Found = { promises: [proven("The card does what it says.")] };

function read(said: string) {
  const lines = said.trimEnd().split("\n");
  const status = /^STATUS: ([a-z-]+)$/.exec(lines.at(-1) ?? "")?.[1];
  const result = lines.find((line) => line.startsWith(FOUND));
  const decide = lines.find((line) => line.startsWith(DECIDE));
  return {
    status: status ?? null,
    decide: decide ? { to_decide: decide.slice(DECIDE.length) } : {},
    text: lines
      .slice(0, -1)
      .filter((line) => line !== result && line !== decide)
      .join("\n")
      .trim(),
    found: result ? (JSON.parse(result.slice(FOUND.length)) as Found) : null,
  };
}

// Calls one of the session's factory tools; the tool's words when it was
// refused.
export async function callTool(
  options: Pick<RunOptions, "mcp" | "alsoMcp">,
  name: string,
  args: Record<string, unknown>,
): Promise<string | null> {
  const mcp = [options.mcp, ...(options.alsoMcp ?? [])].find(
    (one) => one?.name === "factory",
  );
  if (!mcp) return "no factory tools";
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
      params: { name, arguments: args },
    }),
  });
  const { result } = (await answer.json()) as {
    result?: { isError?: boolean; content: { text: string }[] };
  };
  return result?.isError ? (result.content[0]?.text ?? "") : null;
}

// The question a pretend agent's words ask, as `ask` takes it.
function asked(text: string) {
  const ask = readAsk(text);
  if (!ask) return { question: text || "It could not go on.", kind: "cant" };
  const answers = ask.answers
    .map((one, at) => `${String(at + 1)}. ${one.answer}\n   ${one.means}`)
    .join("\n");
  return {
    question: [ask.question, ask.where, answers].filter(Boolean).join("\n\n"),
    kind: "decide",
  };
}

const TRY_WORDS = new Map([
  ["back", "broken"],
  ["needs-you", "needs you"],
]);

export async function finishLike(
  options: RunOptions,
  said: string,
): Promise<void> {
  const { text, status, found: seen, decide } = read(said);
  if (!status || status === "continue") return;
  if (!["done", "back", "needs-you", "already-done"].includes(status)) {
    await callTool(options, "ask", asked(text));
    return;
  }
  // Which words the session takes tells whether it is Try it: its own are
  // refused elsewhere.
  const own = TRY_WORDS.get(status) ?? "works";
  const trying =
    (await callTool(options, "done", { word: own, ...decide })) === null;
  const lines = seen ?? (trying && status === "done" ? PROVEN : null);
  const page = [text, lines ? linesOf(lines) : ""].filter(Boolean).join("\n\n");
  if (page) await callTool(options, "note", { page });
  if (status.startsWith("already"))
    await callTool(options, "done", { word: "nothing to do" });
  else if (!trying && status === "done")
    await callTool(options, "done", { word: "ready" });
}

// A Claude whose every turn calls the tools its words amount to.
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

// The factory's tools for a turn run by itself, closed when the work is
// over.
export async function withFinish<T>(
  copy: string,
  work: (tools: StepTools) => Promise<T>,
  step: StepKind = "build",
): Promise<T> {
  const tools = await startStepTools({ step, copy, card: 7 });
  try {
    return await work(tools);
  } finally {
    await tools.close();
  }
}
