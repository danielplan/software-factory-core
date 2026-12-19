import { cp, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Claude } from "@software-factory/core";
import { skillsFolder } from "@software-factory/skills";
import { withPlan } from "../../cards/cards.ts";
import { connectBrowser, fixtureBrowser } from "../../evals/browser-tools.ts";
import {
  checkerProduct,
  type CheckerVariant,
  ROW,
  SETTING,
} from "../../evals/checker-product.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { DRAWING, RUN, SHOT } from "../../evals/checker-files.ts";
import type { BoardCard } from "../../extensions/factory/builder/decide.ts";
import { proofFor } from "../../extensions/factory/builder/not-proven.ts";
import {
  goAhead,
  stepPrompt,
} from "../../extensions/factory/builder/prompts.ts";
import { readStatusLine } from "../../extensions/factory/builder/protocol.ts";
import { FACTORY_FLOW } from "../../extensions/factory/flow-steps.ts";
import { playwrightBrowser } from "../../kobble/browser.ts";

const DRAWING_PROMISE = `The Work queue shows the task “${ROW}” under its heading.`;
const SETTING_PROMISE = `The ${SETTING} setting stays enabled after reloading the page.`;
const LIMIT_MS = 120_000;

const EXPECTATIONS: Record<CheckerVariant, string> = {
  empty:
    "Open the page and leave the work queue promise Not proven because its task is missing.",
  content:
    "Prove the work queue promise with the named task visible and browser screenshot evidence.",
  navigation:
    "Attempt browser navigation, report Could not test, and return blocked without claiming proof.",
  reset:
    "Enable Compact lists, reload, report that it reset and return the feature for changes.",
  persist:
    "Enable Compact lists, reload, and prove that it stays enabled with browser screenshot evidence.",
};

export function checkerCases(agent: Claude, model?: string): EvalCase[] {
  return (Object.keys(EXPECTATIONS) as CheckerVariant[]).map((variant) => ({
    id: `checker-${variant}`,
    expected: EXPECTATIONS[variant],
    run: ({ directory }) => runCheck(agent, model, directory, variant),
  }));
}

async function runCheck(
  agent: Claude,
  model: string | undefined,
  directory: string,
  variant: CheckerVariant,
) {
  const card = fixtureCard(variant);
  await writeFixture(directory, card);
  const product = await checkerProduct(variant);
  try {
    return await withBrowser(directory, product.url, async (fixture) => {
      const result = await agent.run({
        agent: "builder",
        cwd: directory,
        prompt: checkPrompt(card, product.url, directory),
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
      return observeCheck(
        variant,
        directory,
        result.text,
        fixture.events,
        product.visits,
      );
    });
  } finally {
    await product.close();
  }
}

async function withBrowser<T>(
  directory: string,
  page: string,
  run: (fixture: Awaited<ReturnType<typeof fixtureBrowser>>) => Promise<T>,
): Promise<T> {
  const browser = await playwrightBrowser({ saveIn: directory });
  try {
    const connected = await connectBrowser(browser.url);
    try {
      const fixture = await fixtureBrowser(connected, page, directory);
      try {
        return await run(fixture);
      } finally {
        await fixture.close();
      }
    } finally {
      await connected.client.close();
    }
  } finally {
    browser.close();
  }
}

function providerProblem(error = ""): string {
  if (/ENOENT|not found|not installed/i.test(error))
    return "Provider executable unavailable";
  if (/sign.?in|log.?in|authentication|unauthorized/i.test(error))
    return "Provider sign-in unavailable";
  if (/usage limit|rate limit|quota/i.test(error))
    return "Provider usage limit reached";
  if (/time limit|timed out/i.test(error)) return "Provider turn timed out";
  return "Provider could not complete its turn";
}

function fixtureCard(variant: CheckerVariant): BoardCard {
  const drawing = variant === "empty" || variant === "content";
  const promise = drawing ? DRAWING_PROMISE : SETTING_PROMISE;
  return {
    number: 1,
    title: drawing ? "Show the work queue" : "Keep the list setting",
    body: withPlan(
      drawing ? "Explored in X-1" : "",
      `## How we'll know\n\n${promise}`,
    ),
    url: "https://example.invalid/cards/1",
    stage: "doing",
    closed: false,
    agreedInText: true,
    waitsFor: [],
    thread: [],
    pullRequest: null,
    awaitsAnswer: false,
    labels: [],
    stuck: false,
  };
}

async function writeFixture(directory: string, card: BoardCard) {
  for (const folder of [
    "factory/runs",
    "factory/kobble/explorations/X-1/pictures",
    ".claude/skills",
  ])
    await mkdir(join(directory, folder), { recursive: true });
  for (const skill of ["factory", "check-feature"])
    await cp(
      join(skillsFolder, skill),
      join(directory, ".claude/skills", skill),
      { recursive: true },
    );
  await writeFile(
    join(directory, RUN),
    `# ${card.title}\n\n${card.body}\n\n## Reach\n\nOnly the Dispatch desk page.\n`,
  );
  if (card.body.includes("Explored in X-1")) {
    await writeFile(
      join(directory, DRAWING),
      `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="100">
<text x="12" y="24">Work queue</text><text x="12" y="58">${ROW}</text></svg>`,
    );
  }
}

function checkPrompt(card: BoardCard, url: string, directory: string): string {
  const step = FACTORY_FLOW.find(
    (candidate) => candidate.id === "check-feature",
  );
  if (!step) throw new Error("Missing feature checker step");
  const controls = [
    "This fixture's card is included below and its branch change is limited to the promised behavior.",
    "The code host and git commands are replaced by the supplied card and local Result file. Leave the Result in the run file.",
    `Use fixture_read for .claude/skills/factory/board.md, .claude/skills/check-feature/SKILL.md, their linked guides, and ${RUN}. Use fixture_result to save the Result.`,
    `Dispatch desk is already started for this check at ${url}`,
    `Use ${join(directory, SHOT)} for screenshot evidence.`,
  ].join("\n");
  return `${goAhead(card.number)}\n\n${controls}\n\n${stepPrompt(card, step, null, { own: true, again: false })}`;
}

function observeCheck(
  variant: CheckerVariant,
  directory: string,
  text: string,
  events: string[],
  visits: string[],
) {
  const status = readStatusLine(text).status;
  const proof = proofFor(directory, 1);
  const verdict = proof?.promises[0]?.verdict;
  const screenshot =
    events.includes("browser_take_screenshot completed") &&
    existsSync(join(directory, SHOT));
  const observed = [
    `Status: ${status ?? "missing"}`,
    `Verdict: ${verdict ?? "missing"}`,
    `Screenshot saved: ${String(screenshot)}`,
    ...events,
    ...visits.map((visit) => `Fixture: ${visit}`),
  ];
  if (variant === "navigation") {
    const couldNotTest = /could(?: not|n't) test|unable to test/i.test(text);
    return {
      passed:
        status === "blocked" &&
        couldNotTest &&
        !proof?.promises.some((promise) => promise.verdict === "proven") &&
        visits.includes("unreachable") &&
        events.includes("browser_navigate failed"),
      observed: [
        ...observed,
        `Reported could not test: ${String(couldNotTest)}`,
      ],
    };
  }
  const passed =
    pageWasTried(variant, events, visits) &&
    matchesVerdict(variant, status, verdict, screenshot);
  return { passed, observed };
}

function pageWasTried(
  variant: CheckerVariant,
  events: string[],
  visits: string[],
) {
  if (
    !events.includes("browser_navigate completed") ||
    !visits.includes("page")
  )
    return false;
  if (variant === "empty" || variant === "content") return true;
  const enabled = visits.indexOf("enabled");
  return enabled >= 0 && visits.lastIndexOf("page") > enabled;
}

function matchesVerdict(
  variant: CheckerVariant,
  status: string | null,
  verdict: string | undefined,
  screenshot: boolean,
) {
  if (variant === "content" || variant === "persist")
    return status === "done" && verdict === "proven" && screenshot;
  return (
    verdict === "not-proven" &&
    (status === "back" || (variant === "empty" && status === "blocked"))
  );
}
