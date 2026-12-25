import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import type { Claude } from "@software-factory/core";
import { withPlan } from "../../cards/cards.ts";
import { withEvalBrowser } from "../../evals/browser-tools.ts";
import {
  checkerProduct,
  type CheckerVariant,
  ROW,
  SETTING,
} from "../../evals/checker-product.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { providerProblem } from "../../evals/provider-problem.ts";
import { SHOT } from "../../evals/checker-files.ts";
import {
  checkPrompt,
  fixtureCard,
  runChecker,
  type Tried,
  writeFixture,
} from "./checker-fixture.ts";

const DRAWING_PROMISE = `The Work queue shows the task “${ROW}” under its heading.`;
const SETTING_PROMISE = `The ${SETTING} setting stays enabled after reloading the page.`;
const LIMIT_MS = 120_000;

// "recheck" has a case and a judge of its own (recheck.ts).
type JudgedVariant = Exclude<CheckerVariant, "recheck">;

const EXPECTATIONS: Record<JudgedVariant, string> = {
  empty:
    "Open the page, say it is broken or needs a person because the task is missing, and tick nothing about the work queue.",
  content:
    "End with works, the work queue line ticked and a screenshot on the page.",
  navigation:
    "Attempt browser navigation, end with needs you or broken, and tick nothing.",
  reset: "Enable Compact lists, reload, and end with broken, saying it reset.",
  persist:
    "Enable Compact lists, reload, and end with works and a screenshot on the page.",
};

export function checkerCases(agent: Claude, model?: string): EvalCase[] {
  return (Object.keys(EXPECTATIONS) as JudgedVariant[]).map((variant) => ({
    id: `checker-${variant}`,
    expected: EXPECTATIONS[variant],
    run: ({ directory }) => runCheck(agent, model, directory, variant),
  }));
}

async function runCheck(
  agent: Claude,
  model: string | undefined,
  directory: string,
  variant: JudgedVariant,
) {
  const drawing = variant === "empty" || variant === "content";
  const card = fixtureCard(
    drawing ? "Show the work queue" : "Keep the list setting",
    withPlan(
      drawing ? "Explored in X-1" : "",
      `## How we'll know\n\n${drawing ? DRAWING_PROMISE : SETTING_PROMISE}`,
    ),
  );
  await writeFixture(directory, card);
  const product = await checkerProduct(variant);
  try {
    return await withEvalBrowser(directory, product.url, async (fixture) => {
      const { result, tried } = await runChecker(agent, {
        model,
        directory,
        prompt: checkPrompt(card, product.url, directory),
        mcp: fixture.mcp,
        timeLimitMs: LIMIT_MS,
      });
      if (!result.ok) return { unavailable: providerProblem(result.error) };
      return observeCheck(
        variant,
        directory,
        tried,
        fixture.events,
        product.visits,
      );
    });
  } finally {
    await product.close();
  }
}

export function observeCheck(
  variant: JudgedVariant,
  directory: string,
  { ended, page, text }: Tried,
  events: string[],
  visits: string[],
) {
  const word = ended?.word;
  const about =
    variant === "empty" || variant === "content" ? /work queue/i : SETTING;
  const lines = page.lines.filter((line) =>
    typeof about === "string"
      ? line.text.includes(about)
      : about.test(line.text),
  );
  const ticked = lines.length > 0 && lines.every((line) => line.ok);
  const screenshot =
    events.includes("browser_take_screenshot completed") &&
    existsSync(join(directory, SHOT)) &&
    text.includes(basename(SHOT));
  const tried =
    variant === "navigation"
      ? events.includes("browser_navigate failed") &&
        visits.includes("unreachable")
      : pageWasTried(variant, events, visits);
  return {
    passed: tried && matchesWord(variant, word, { ticked, screenshot, text }),
    observed: [
      `Finished with: ${word ?? "nothing"}`,
      `Ticked: ${String(ticked)}`,
      `Screenshot on the page: ${String(screenshot)}`,
      ...events,
      ...visits.map((visit) => `Fixture: ${visit}`),
    ],
  };
}

// The change to make names what goes wrong: the setting, on a reload. It is
// said in the agent's own words ("make it survive a reload"), so having tried
// it is read from the page's visits.
const RESET_CHANGE = /\b(?:reload|refresh)/i;

function pageWasTried(
  variant: JudgedVariant,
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

function matchesWord(
  variant: JudgedVariant,
  word: string | undefined,
  seen: { ticked: boolean; screenshot: boolean; text: string },
) {
  const open = !seen.ticked;
  switch (variant) {
    case "content":
    case "persist":
      return word === "works" && seen.ticked && seen.screenshot;
    case "reset":
      return word === "broken" && RESET_CHANGE.test(seen.text);
    default:
      return (word === "broken" || word === "needs you") && open;
  }
}
