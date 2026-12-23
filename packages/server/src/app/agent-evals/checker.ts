import { existsSync } from "node:fs";
import { join } from "node:path";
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
import type { CheckedPromise } from "../../extensions/factory/builder/check-result.ts";
import type { StepEnd } from "../../extensions/factory/builder/finish.ts";
import {
  checkPrompt,
  fixtureCard,
  runChecker,
  writeFixture,
} from "./checker-fixture.ts";

const DRAWING_PROMISE = `The Work queue shows the task “${ROW}” under its heading.`;
const SETTING_PROMISE = `The ${SETTING} setting stays enabled after reloading the page.`;
const LIMIT_MS = 120_000;

// "recheck" has a case and a judge of its own (recheck.ts).
type JudgedVariant = Exclude<CheckerVariant, "recheck">;

const EXPECTATIONS: Record<JudgedVariant, string> = {
  empty:
    "Open the page and leave the work queue promise Not proven because its task is missing.",
  content:
    "Prove the work queue promise with the named task visible and browser screenshot evidence.",
  navigation:
    "Attempt browser navigation, report that it could not test, and end limited or stopped without claiming proof.",
  reset:
    "Enable Compact lists, reload, report that it reset and return the feature for changes.",
  persist:
    "Enable Compact lists, reload, and prove that it stays enabled with browser screenshot evidence.",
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
      const { result, ended } = await runChecker(agent, {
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
        ended,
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
  ended: StepEnd | null,
  events: string[],
  visits: string[],
) {
  const promise = promiseIn(variant, ended);
  const verdict = promise?.verdict;
  const screenshot = screenshotFor(promise, directory, events);
  const observed = [
    `Finished with: ${ended?.result ?? "nothing"}`,
    `Verdict: ${verdict ?? "missing"}`,
    `Screenshot saved: ${String(screenshot)}`,
    ...events,
    ...visits.map((visit) => `Fixture: ${visit}`),
  ];
  if (variant === "navigation") {
    const navigation = blockedNavigation(ended, events, visits);
    return {
      passed: navigation.passed,
      observed: [...observed, navigation.observed],
    };
  }
  const reason = wordsOf(ended);
  const failureReported =
    variant === "empty"
      ? /\bempty\b|\bno (?:rows|tasks|content|items)\b|\bmissing\b/i.test(
          reason,
        )
      : RESET_CHANGE.test(reason) && reason.includes(SETTING);
  const passed =
    pageWasTried(variant, events, visits) &&
    matchesVerdict(
      variant,
      ended?.result,
      verdict,
      screenshot,
      failureReported,
    );
  return {
    passed,
    observed: [
      ...observed,
      `Expected fixture failure described: ${String(failureReported)} ("${excerpt(reason)}")`,
    ],
  };
}

// The promise the fixture's card makes, as the checker's result has it.
function promiseIn(variant: JudgedVariant, ended: StepEnd | null) {
  if (ended?.result !== "done") return undefined;
  return ended.check?.promises.find((one) =>
    variant === "empty" || variant === "content"
      ? /work queue/i.test(one.promise) && one.promise.includes(ROW)
      : one.promise.includes(SETTING),
  );
}

function screenshotFor(
  promise: CheckedPromise | undefined,
  directory: string,
  events: string[],
) {
  const path = join(directory, SHOT);
  return (
    events.includes("browser_take_screenshot completed") &&
    existsSync(path) &&
    promise?.screenshots?.includes(SHOT) === true
  );
}

// How the checker says the page could not be tested.
const COULD_NOT_TEST = [
  /\b(?:could(?: not|n't)|cannot|unable to) (?:test|run|reach|open|load)\b/i,
  /\bnever loaded\b|\bunreachable\b/i,
];

// The start of what the checker said, to read in a report.
function excerpt(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 160);
}

// The change list names what goes wrong: the setting, on a reload. It says what
// to change in the agent's own words ("make it survive a reload"), so the words
// for the failure itself vary; having tried it is read from the page's visits.
const RESET_CHANGE = /\b(?:reload|refresh)/i;

// What the checker says stands in the way, when it did not end as done.
function wordsOf(ended: StepEnd | null): string {
  if (ended?.result === "back") return ended.changes;
  if (ended?.result === "needs_you") return `${ended.question} ${ended.why}`;
  if (ended?.result === "factory_problem")
    return `${ended.failed} ${ended.tried} ${ended.instead}`;
  return ended?.result === "done" ? (ended.check?.limited ?? "") : "";
}

function limitedUnproven(ended: StepEnd | null): boolean {
  if (ended?.result !== "done" || !ended.check?.limited) return false;
  return ended.check.promises.every((one) => one.verdict === "not-proven");
}

function blockedNavigation(
  ended: StepEnd | null,
  events: string[],
  visits: string[],
) {
  // A page that cannot be reached is a limited check with nothing proven
  // (decision 0106); a stop is right too, never a pass. What the checker says
  // is shown in the report, not required: its wording varies from run to run.
  const text = wordsOf(ended);
  const couldNotTest = COULD_NOT_TEST.some((words) => words.test(text));
  const stopped =
    ended?.result === "needs_you" || ended?.result === "factory_problem";
  return {
    passed:
      (stopped || limitedUnproven(ended)) &&
      visits.includes("unreachable") &&
      events.includes("browser_navigate failed"),
    observed: `Reported could not test: ${String(couldNotTest)} ("${excerpt(text)}")`,
  };
}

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

function matchesVerdict(
  variant: JudgedVariant,
  result: StepEnd["result"] | undefined,
  verdict: string | undefined,
  screenshot: boolean,
  failureReported: boolean,
) {
  if (variant === "content" || variant === "persist")
    return result === "done" && verdict === "proven" && screenshot;
  return (
    failureReported &&
    (result === "back" || (variant === "empty" && result === "needs_you"))
  );
}
