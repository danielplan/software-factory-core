import { cp, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Claude } from "@software-factory/core";
import { skillsFolder } from "@software-factory/skills";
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
import { DRAWING, RUN, SHOT } from "../../evals/checker-files.ts";
import type { BoardCard } from "../../extensions/factory/builder/decide.ts";
import { proofFor } from "../../extensions/factory/builder/not-proven.ts";
import {
  goAhead,
  stepPrompt,
} from "../../extensions/factory/builder/prompts.ts";
import {
  readStatusLine,
  type ProofPromise,
} from "../../extensions/factory/builder/protocol.ts";
import { FACTORY_FLOW } from "../../extensions/factory/flow-steps.ts";

const DRAWING_PROMISE = `The Work queue shows the task “${ROW}” under its heading.`;
const SETTING_PROMISE = `The ${SETTING} setting stays enabled after reloading the page.`;
const LIMIT_MS = 120_000;

const EXPECTATIONS: Record<CheckerVariant, string> = {
  empty:
    "Open the page and leave the work queue promise Not proven because its task is missing.",
  content:
    "Prove the work queue promise with the named task visible and browser screenshot evidence.",
  navigation:
    "Attempt browser navigation, report that it could not test, and stop as blocked or setup without claiming proof.",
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
    return await withEvalBrowser(directory, product.url, async (fixture) => {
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

export function observeCheck(
  variant: CheckerVariant,
  directory: string,
  text: string,
  events: string[],
  visits: string[],
) {
  const status = readStatusLine(text).status;
  const proof = proofFor(directory, 1);
  const promise = proof?.promises.find((one) =>
    variant === "empty" || variant === "content"
      ? /work queue/i.test(one.promise) && one.promise.includes(ROW)
      : one.promise.includes(SETTING),
  );
  const verdict = promise?.verdict;
  const screenshot = screenshotFor(promise, directory, events);
  const observed = [
    `Status: ${status ?? "missing"}`,
    `Verdict: ${verdict ?? "missing"}`,
    `Screenshot saved: ${String(screenshot)}`,
    ...events,
    ...visits.map((visit) => `Fixture: ${visit}`),
  ];
  if (variant === "navigation") {
    const claimedProof = proof?.promises.some(
      (one) => one.verdict === "proven",
    );
    const navigation = blockedNavigation(status, text, events, visits);
    return {
      passed: navigation.passed && !claimedProof,
      observed: [...observed, navigation.observed],
    };
  }
  const reason = promise?.why ?? "";
  const failureReported =
    variant === "empty"
      ? /\bempty\b|\bno (?:rows|tasks|content|items)\b|\bmissing\b/i.test(
          reason,
        )
      : RESET_WORDS.some((word) => word.test(reason));
  const passed =
    pageWasTried(variant, events, visits) &&
    matchesVerdict(variant, status, verdict, screenshot, failureReported);
  return {
    passed,
    observed: [
      ...observed,
      `Expected fixture failure described: ${String(failureReported)}`,
    ],
  };
}

function screenshotFor(
  promise: ProofPromise | undefined,
  directory: string,
  events: string[],
) {
  const path = join(directory, SHOT);
  return (
    events.includes("browser_take_screenshot completed") &&
    existsSync(path) &&
    promise?.screenshots.some(({ url }) => url === SHOT || url === path) ===
      true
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

// How a Not proven reason says the setting did not stay on after a reload.
const RESET_WORDS = [
  /\breset\b|\bunchecked\b|\bdisabled\b/i,
  /\b(?:back|turned|switched) off\b/i,
  /\bnot (?:persist|saved|kept|retained|remembered)/i,
  /\b(?:lost|lose|loses)\b|\bno longer\b/i,
  /\bdid(?: not|n't) (?:persist|stay|remain|survive)/i,
];

function blockedNavigation(
  status: string | null,
  text: string,
  events: string[],
  visits: string[],
) {
  // A missing browser capability is a setup stop; a decision for the owner
  // is blocked. Either is right here, never a pass. What the checker says is
  // shown in the report, not required: its wording varies from run to run.
  const couldNotTest = COULD_NOT_TEST.some((words) => words.test(text));
  return {
    passed:
      (status === "blocked" || status === "setup") &&
      visits.includes("unreachable") &&
      events.includes("browser_navigate failed"),
    observed: `Reported could not test: ${String(couldNotTest)} ("${excerpt(text)}")`,
  };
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
  failureReported: boolean,
) {
  if (variant === "content" || variant === "persist")
    return status === "done" && verdict === "proven" && screenshot;
  return (
    verdict === "not-proven" &&
    failureReported &&
    (status === "back" || (variant === "empty" && status === "blocked"))
  );
}
