import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { Codex, WarmClaude } from "@software-factory/core";

import { conversationCases } from "./agent-evals/conversation-cases.ts";
import { featureCases } from "./agent-evals/feature-cases.ts";
import { runEvals, type EvalOptions } from "./agent-evals/runner.ts";

const cases = [...featureCases, ...conversationCases];
const args = parseArgs({
  options: {
    provider: { type: "string", default: "codex" },
    model: { type: "string" },
    case: { type: "string", multiple: true },
    repeat: { type: "string", default: "1" },
    list: { type: "boolean" },
    json: { type: "boolean" },
  },
}).values;

function selectedCases() {
  return (
    args.case?.map((id) => {
      const test = cases.find((one) => one.id === id);
      if (!test) throw new Error(`Unknown eval case: ${id}. Use --list.`);
      return test;
    }) ?? cases
  );
}

function providerOptions(): EvalOptions & { executable: string } {
  const provider = args.provider;
  if (provider !== "codex" && provider !== "claude")
    throw new Error("Choose --provider codex or --provider claude.");
  const repeat = Number(args.repeat);
  if (!Number.isInteger(repeat) || repeat < 1 || repeat > 10)
    throw new Error("Choose --repeat from 1 to 10.");
  const executable =
    provider === "codex"
      ? (process.env.CODEX_PATH ?? "codex")
      : (process.env.CLAUDE_PATH ?? "claude");
  const version = spawnSync(executable, ["--version"], {
    encoding: "utf8",
    timeout: 10_000,
  });
  const unavailable =
    version.status !== 0
      ? (version.error?.message ?? "The provider CLI did not start.")
      : undefined;
  return { provider, repeat, executable, unavailable, model: args.model };
}

async function main() {
  if (args.list) {
    for (const test of cases) console.log(`${test.id}\t${test.expected}`);
    return;
  }
  const options = providerOptions();
  const agent =
    options.provider === "codex"
      ? new Codex(options.executable)
      : new WarmClaude(options.executable);
  for await (const result of runEvals(selectedCases(), agent, options)) {
    if (result.status !== "pass") process.exitCode = 1;
    if (args.json) console.log(JSON.stringify(result));
    else {
      console.log(
        `${result.status.toUpperCase()} ${result.case} #${String(result.trial)} (${result.provider}, ${result.model}, ${String(result.durationMs)} ms)`,
      );
      console.log(
        `  Expected: ${result.expected}\n  Observed: ${JSON.stringify(result.observed)}`,
      );
    }
  }
}

await main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
});
