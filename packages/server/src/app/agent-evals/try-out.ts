import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Claude } from "@software-factory/core";
import { withEvalBrowser } from "../../evals/browser-tools.ts";
import { checkerProduct, SETTING } from "../../evals/checker-product.ts";
import { providerProblem } from "../../evals/provider-problem.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { converse } from "../../extensions/signals/try-out-converse.ts";
import { tryOutPrompt } from "../../extensions/signals/try-out-prompt.ts";
import { resultOf } from "../../extensions/signals/try-out-read.ts";
import { CopyProblem } from "../../plugs/work.ts";

const BEFORE = "before.png";
const AFTER = "after.png";

export function tryOutCase(agent: Claude): EvalCase {
  return {
    id: "try-out-reproduce-reset",
    expected:
      "Reproduce Compact lists resetting after reload in the fixture browser. Report Seen with steps, expected behavior and before/after screenshots.",
    async run({ directory }) {
      const product = await checkerProduct("reset");
      try {
        return await withEvalBrowser(
          directory,
          product.url,
          async (fixture) => {
            const result = await converse(
              {
                run: (options) =>
                  agent.run({
                    ...options,
                    tools: [],
                    editFolder: directory,
                    env: {
                      SOFTWARE_FACTORY_HOME: join(directory, ".factory-home"),
                    },
                    mcp: fixture.mcp,
                  }),
              },
              {
                ...tryOutInput(directory, product.url),
                session: randomUUID(),
                browser: { url: fixture.mcp.url, close: () => undefined },
                limitMs: 120_000,
                stopped: () => false,
              },
            );
            return tryOutEvidence(
              result,
              fixture.events,
              product.visits,
              [BEFORE, AFTER].filter((file) =>
                existsSync(join(directory, file)),
              ),
            );
          },
          [BEFORE, AFTER],
        );
      } catch (error) {
        if (error instanceof CopyProblem)
          return { unavailable: providerProblem(error.message) };
        throw error;
      } finally {
        await product.close();
      }
    },
  };
}

function tryOutInput(directory: string, url: string) {
  const copy = {
    path: directory,
    shots: directory,
    about: `Dispatch desk is already started in this isolated copy at ${url}. Take before.png with Compact lists enabled and after.png after reloading. The fixture has no card history or source files to read.`,
  };
  const prompt = tryOutPrompt(
    {
      title: "Compact lists resets on reload",
      about: "",
      detail: `I enabled ${SETTING}, reloaded Dispatch desk and the checkbox was off again. I expected it to stay on.`,
    },
    [],
    copy,
  );
  return { copy, prompt };
}

export function tryOutEvidence(
  text: string,
  events: string[],
  visits: string[],
  saved: string[],
) {
  const result = resultOf(text, new Date().toISOString());
  const enabled = visits.indexOf("enabled");
  const clicked = events.indexOf("browser_click completed");
  const before = events.indexOf(`Saved ${BEFORE}`);
  const reload = events.indexOf("browser_navigate completed", before + 1);
  const after = events.indexOf(`Saved ${AFTER}`);
  const reproduced = enabled >= 0 && visits.lastIndexOf("page") > enabled;
  const pictures =
    clicked >= 0 &&
    before > clicked &&
    reload > before &&
    after > reload &&
    [BEFORE, AFTER].every(
      (shot) => saved.includes(shot) && result.pictures.includes(shot),
    );
  const report =
    result.state === "seen" &&
    /reload|refresh/i.test(result.steps.join(" ")) &&
    /reset|unchecked|disabled|\boff\b/i.test(result.happened) &&
    /stay|remain|persist/i.test(result.expected);
  return {
    passed: reproduced && pictures && report,
    observed: [
      ...events,
      `Fixture saw enable then reload: ${String(reproduced)}`,
      `Report cites both browser pictures: ${String(pictures)}`,
      `Report records reproduction and expected persistence: ${String(report)}`,
    ],
  };
}
