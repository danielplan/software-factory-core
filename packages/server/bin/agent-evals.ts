// The agent evals (`npm run eval:agents`). Try a new case against the old
// guides first: one that passes there too guards the behaviour, it does not
// prove the change. One failed trial is not yet a regression, since some cases
// judge an answer by its words: run two or more (--trials), with the old
// guides too.

import { parseArgs } from "node:util";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { Codex, WarmClaude, type Claude } from "@software-factory/core";
import { checkerCases } from "../src/app/agent-evals/checker.ts";
import { recheckCase } from "../src/app/agent-evals/recheck.ts";
import { wordCases } from "../src/app/agent-evals/word.ts";
import { conversationCases } from "../src/app/agent-evals/conversations.ts";
import { MAX_TRIALS, runAgentEvals } from "../src/evals/runner.ts";

function claudeAdapter(): Claude {
  const warm = new WarmClaude(process.env.CLAUDE_PATH ?? "claude");
  return {
    run: (options) =>
      warm.run({ session: { id: randomUUID(), resume: false }, ...options }),
  };
}

async function main() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      case: { type: "string", multiple: true },
      provider: { type: "string" },
      model: { type: "string" },
      trials: { type: "string", default: "1" },
      help: { type: "boolean" },
    },
  });
  const provider = values.provider;
  const agent = provider === "claude" ? claudeAdapter() : new Codex();
  const cases = [
    ...checkerCases(agent, values.model),
    recheckCase(agent, values.model),
    ...wordCases(agent, values.model),
    ...conversationCases(agent, values.model),
  ];
  if (values.help) {
    console.log(
      "Usage: npm run eval:agents -- --provider claude|codex [--case ID] [--model MODEL] [--trials N]",
    );
    console.log(`Cases: all, ${cases.map((one) => one.id).join(", ")}`);
    console.log(
      `Repeat --case to select several. Trials are between 1 and ${String(MAX_TRIALS)}.`,
    );
    return;
  }
  if (provider !== "claude" && provider !== "codex")
    throw new Error("Specify --provider claude or --provider codex.");
  const requested = values.case ?? ["all"];
  for (const id of requested)
    if (id !== "all" && !cases.some((one) => one.id === id))
      throw new Error(`Unknown case: ${id}`);
  const scratch = resolve("factory/scratch");
  await mkdir(scratch, { recursive: true });
  const results = await runAgentEvals({
    provider,
    ...(values.model ? { model: values.model } : {}),
    trials: Number(values.trials),
    scratch,
    cases: cases.filter(
      (one) => requested.includes("all") || requested.includes(one.id),
    ),
  });
  for (const result of results) {
    console.error(
      `${result.case} #${String(result.trial)} ${result.status} (${result.provider}, ${result.model}, ${String(result.durationMs)} ms)`,
    );
    console.error(`  Expected: ${result.expected}`);
    console.error(`  Observed: ${result.observed.join("; ")}`);
  }
  const counts = { pass: 0, fail: 0, unavailable: 0 };
  for (const { status } of results) counts[status] += 1;
  console.error(
    `${String(counts.pass)} passed, ${String(counts.fail)} failed, ${String(counts.unavailable)} unavailable`,
  );
  console.log(JSON.stringify({ counts, results }, null, 2));
}

await main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "The eval could not start.",
  );
  process.exitCode = 1;
});
