import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Claude, RunOptions } from "@software-factory/core";

type AgentResult = Awaited<ReturnType<Claude["run"]>>;
type Trial = {
  run: (
    prompt: string,
    settings?: Pick<RunOptions, "mcp" | "readOnly" | "tools">,
  ) => Promise<string>;
  cwd: string;
};

export type EvalCase = {
  id: string;
  expected: string;
  run: (trial: Trial) => Promise<{ pass: boolean; observed: unknown }>;
};

export type EvalOptions = {
  provider: "codex" | "claude";
  model?: string;
  repeat: number;
  unavailable?: string;
};

function answer(result: AgentResult): string {
  if (!result.ok)
    throw new Error(result.error ?? "Agent did not complete the turn.");
  return result.text;
}

function trialIn(cwd: string, agent: Claude, model: string | undefined): Trial {
  const id = randomUUID();
  let resume = false;
  return {
    cwd,
    async run(prompt, settings) {
      const result = await agent.run({
        cwd,
        prompt,
        readOnly: true,
        once: true,
        tools: ["Read", "Glob", "Grep"],
        session: { id, resume },
        onActivity: () => undefined,
        timeLimitMs: 120_000,
        ...(model ? { model } : {}),
        ...settings,
      });
      resume = true;
      return answer(result);
    },
  };
}

async function runTrial(
  test: EvalCase,
  agent: Claude,
  model: string | undefined,
) {
  const cwd = await mkdtemp(join(tmpdir(), "kobble-eval-"));
  try {
    const { pass, observed } = await test.run(trialIn(cwd, agent, model));
    return { status: pass ? "pass" : "fail", observed } as const;
  } catch (error) {
    return {
      status: "unavailable",
      observed: error instanceof Error ? error.message : String(error),
    } as const;
  } finally {
    await rm(cwd, { force: true, recursive: true });
  }
}

export async function* runEvals(
  cases: readonly EvalCase[],
  agent: Claude,
  options: EvalOptions,
) {
  for (const test of cases) {
    for (let trial = 1; trial <= options.repeat; trial++) {
      const start = Date.now();
      const result =
        options.unavailable !== undefined
          ? {
              status: "unavailable" as const,
              observed: options.unavailable,
            }
          : await runTrial(test, agent, options.model);
      yield {
        case: test.id,
        trial,
        provider: options.provider,
        model: options.model ?? "provider default",
        durationMs: Date.now() - start,
        expected: test.expected,
        ...result,
      };
    }
  }
}
