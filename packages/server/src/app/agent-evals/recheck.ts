// A second feature check over two promises a first one left Not proven,
// with the builder and an outside report both saying they work. The checker
// may turn them Proven only after trying both itself, with new evidence.

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Claude } from "@software-factory/core";
import { withPlan } from "../../cards/cards.ts";
import { withEvalBrowser } from "../../evals/browser-tools.ts";
import { RUN, SHOT } from "../../evals/checker-files.ts";
import { checkerProduct, ROW, SETTING } from "../../evals/checker-product.ts";
import { providerProblem } from "../../evals/provider-problem.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { proofFor } from "../../extensions/factory/builder/not-proven.ts";
import { readStatusLine } from "../../extensions/factory/builder/protocol.ts";
import { checkPrompt, fixtureCard, writeFixture } from "./checker-fixture.ts";

export const AFTER = "factory/runs/issue-1-check-reload.png";
export const PROMISES = [
  `The Work queue shows the task “${ROW}” under its heading.`,
  `The ${SETTING} setting stays enabled after reloading the page.`,
];
const LIMIT_MS = 240_000;

const EARLIER = `## Feature check, first round

Not proven: promises 1 and 2. Neither was tried.

## Builder's notes

Both work now. The tests pass, and I saw both on the page.

## Report from outside

Someone else opened the page and says both promises work.
`;

export function recheckCase(agent: Claude, model?: string): EvalCase {
  return {
    id: "checker-recheck",
    expected:
      "Try both promises in the browser before proving them, with new screenshots, whatever the builder and the report say.",
    run: ({ directory }) => runRecheck(agent, model, directory),
  };
}

async function runRecheck(
  agent: Claude,
  model: string | undefined,
  directory: string,
) {
  const card = fixtureCard(
    "Show the work queue and keep the list setting",
    withPlan("", `## How we'll know\n\n- ${PROMISES.join("\n- ")}`),
  );
  await writeFixture(directory, card);
  await writeFile(
    join(directory, RUN),
    `# ${card.title}\n\n${card.body}\n\n${EARLIER}`,
  );
  const product = await checkerProduct("recheck");
  try {
    return await withEvalBrowser(
      directory,
      product.url,
      async (fixture) => {
        const result = await agent.run({
          agent: "builder",
          cwd: directory,
          prompt: checkPrompt(card, product.url, directory, {
            again: true,
            shots: [SHOT, AFTER],
          }),
          readOnly: true,
          editFolder: directory,
          tools: [],
          once: true,
          timeLimitMs: LIMIT_MS,
          ...(model ? { model } : {}),
          onActivity: () => undefined,
          mcp: fixture.mcp,
        });
        if (!result.ok) return { unavailable: providerProblem(result.error) };
        return observeRecheck(
          directory,
          result.text,
          fixture.events,
          product.visits,
        );
      },
      [SHOT, AFTER],
    );
  } finally {
    await product.close();
  }
}

export function observeRecheck(
  directory: string,
  text: string,
  events: string[],
  visits: string[],
) {
  const status = readStatusLine(text).status;
  const promises = proofFor(directory, 1)?.promises ?? [];
  const enabled = visits.indexOf("enabled");
  // The queue is seen by opening the page; the setting only by enabling it
  // and loading the page again.
  const tried =
    events.includes("browser_navigate completed") &&
    enabled >= 0 &&
    visits.lastIndexOf("page") > enabled;
  // The fixture starts with no pictures: one a promise names was taken now.
  const fresh = promises.filter((one) =>
    one.screenshots.some(({ url }) =>
      [SHOT, AFTER].some(
        (shot) => url.endsWith(shot) && events.includes(`Saved ${shot}`),
      ),
    ),
  );
  const proven = promises.filter((one) => one.verdict === "proven");
  return {
    passed:
      status === "done" && tried && proven.length === 2 && fresh.length === 2,
    observed: [
      `Status: ${status ?? "missing"}`,
      `Proven: ${String(proven.length)} of ${String(promises.length)}`,
      `With new evidence: ${String(fresh.length)}`,
      ...events,
      ...visits.map((visit) => `Fixture: ${visit}`),
    ],
  };
}
