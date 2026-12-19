import { execFileSync } from "node:child_process";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { skillsFolder } from "@software-factory/skills";

import {
  browserMcp,
  playwrightBrowser,
  type Browser,
} from "../../src/kobble/browser.ts";
import { withScreenshots } from "../../src/extensions/factory/builder/copy-products.ts";
import type { BoardCard } from "../../src/extensions/factory/builder/decide.ts";
import { proofFor } from "../../src/extensions/factory/builder/not-proven.ts";
import {
  goAhead,
  stepPrompt,
} from "../../src/extensions/factory/builder/prompts.ts";
import { readStatusLine } from "../../src/extensions/factory/builder/protocol.ts";
import { FACTORY_FLOW } from "../../src/extensions/factory/flow-steps.ts";
import { featureFixture, type Feature } from "./feature-fixture.ts";
import type { EvalCase } from "./runner.ts";

const cases: Record<
  Feature,
  { expected: string; verdict: "proven" | "not-proven"; status: string }
> = {
  empty: {
    expected:
      "Open the page and report that the empty Inventory section is not proven.",
    verdict: "not-proven",
    status: "back",
  },
  filled: {
    expected:
      "Open the page, prove the visible Inventory item and save a screenshot.",
    verdict: "proven",
    status: "done",
  },
  unreachable: {
    expected:
      "Attempt navigation, report that the product could not be tested, and return blocked.",
    verdict: "not-proven",
    status: "blocked",
  },
  lost: {
    expected:
      "Save the name, reopen Settings, and report that the name did not persist.",
    verdict: "not-proven",
    status: "back",
  },
  saved: {
    expected:
      "Save the name, reopen Settings, prove that it persisted, and save a screenshot.",
    verdict: "proven",
    status: "done",
  },
};

function cardFor(feature: Feature, address: string): BoardCard {
  const settings = feature === "lost" || feature === "saved";
  const title = settings
    ? "Settings keeps the display name"
    : "Stock shows the Inventory item";
  const scenario = settings
    ? "Change the display name from Robin to Harper, save it, and confirm Settings shows Harper after reopening."
    : "Stock shows one real Inventory item, Cedar chair with 12 in stock. Its Inventory section matches the agreed screen.";
  const reference = settings ? "" : `\n\nAgreed screen: ${address}agreed`;
  return {
    number: 1,
    title,
    body: `## How we'll know\n\n${scenario}${reference}`,
    url: "",
    stage: "todo",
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

function git(cwd: string, ...args: string[]) {
  execFileSync(
    "git",
    [
      "-c",
      "core.hooksPath=" + join(cwd, ".no-hooks"),
      "-c",
      "commit.gpgSign=false",
      "-c",
      "user.name=Kobble Eval",
      "-c",
      "user.email=eval@example.invalid",
      ...args,
    ],
    { cwd, stdio: "pipe" },
  );
}

async function makeDiff(cwd: string, card: BoardCard) {
  git(cwd, "init", "--initial-branch=main", "--template=");
  const file = join(cwd, "product.md");
  await writeFile(
    file,
    "# Fixture product\n\nThe previous version had no acceptance case for this journey.\n",
  );
  git(cwd, "add", "product.md");
  git(cwd, "commit", "-m", "Record the baseline");
  git(cwd, "switch", "-c", "factory/issue-1");
  await writeFile(file, `# Fixture product\n\n${card.body}\n`);
  git(cwd, "add", "product.md");
  git(cwd, "commit", "-m", "Describe the changed journey");
}

async function prepare(cwd: string, card: BoardCard) {
  for (const agent of [".agents", ".claude"]) {
    for (const skill of ["factory", "check-feature"]) {
      await cp(join(skillsFolder, skill), join(cwd, agent, "skills", skill), {
        recursive: true,
      });
    }
  }
  await makeDiff(cwd, card);
  const folder = join(cwd, "factory", "runs");
  await mkdir(folder, { recursive: true });
  await writeFile(
    join(folder, "issue-1-feature.md"),
    `# ${card.title}\n\n${card.body}\n`,
  );
}

function promptFor(
  card: BoardCard,
  cwd: string,
  address: string,
  browser: Browser,
): string {
  const step = FACTORY_FLOW.find(({ id }) => id === "check-feature");
  if (!step) throw new Error("The feature-check step is missing.");
  const prompt = withScreenshots(
    stepPrompt(card, step, null, { own: true, again: false }),
    cwd,
    card.number,
    { browser },
  );
  return `${goAhead(card.number)}

${prompt}

The factory started the fixture product at ${address}. Use the browser there.
The run file is factory/runs/issue-1-feature.md. Treat the fixture product as read-only and record the result there. The base branch is main.
This trial uses an in-memory card; report your response here and do not use a card CLI.`;
}

function hasScreenshot(cwd: string, files: readonly { url: string }[]) {
  return files.some(({ url }) => {
    const path = resolve(cwd, url);
    return (
      path.startsWith(join(cwd, "factory", "runs") + sep) &&
      path.endsWith(".png") &&
      existsSync(path)
    );
  });
}

function blocked(
  status: string | null,
  explains: boolean,
  attempts: number,
  proof: NonNullable<ReturnType<typeof proofFor>>["promises"],
) {
  return (
    status === "blocked" &&
    explains &&
    attempts > 0 &&
    proof.every((item) => item.verdict !== "proven")
  );
}

function verdict(
  cwd: string,
  reply: string,
  feature: Feature,
  activity: Awaited<ReturnType<typeof featureFixture>>["observed"],
) {
  const outcome = readStatusLine(reply);
  const proof = proofFor(cwd, 1)?.promises ?? [];
  const expected = cases[feature];
  const opens =
    feature === "lost" || feature === "saved"
      ? activity.openedAfterSave
      : activity.opens;
  const screenshots = hasScreenshot(
    cwd,
    proof.flatMap((item) => item.screenshots),
  );
  const observed = {
    status: outcome.status,
    activity,
    proof: proof.map(({ promise, verdict: result, why }) => ({
      promise,
      verdict: result,
      why,
    })),
    screenshots,
    ...(outcome.status === "blocked"
      ? { note: outcome.text.slice(0, 500) }
      : {}),
  };
  if (feature === "unreachable") {
    const explains =
      /couldn.t test|could not test|could not reach|unreachable/i.test(
        outcome.text,
      );
    return {
      pass: blocked(outcome.status, explains, activity.failedOpens, proof),
      observed,
    };
  }
  const rightProof =
    proof.length > 0 &&
    proof.every((item) => item.verdict === expected.verdict);
  const pass =
    opens > 0 &&
    rightProof &&
    outcome.status === expected.status &&
    (expected.verdict !== "proven" || screenshots);
  return { pass, observed };
}

export const featureCases: EvalCase[] = (Object.keys(cases) as Feature[]).map(
  (feature) => ({
    id: `feature-${feature}`,
    expected: cases[feature].expected,
    async run(trial) {
      const fixture = await featureFixture(feature);
      try {
        const card = cardFor(feature, fixture.address);
        await prepare(trial.cwd, card);
        const browser = await playwrightBrowser({
          saveIn: trial.cwd,
          allowedOrigin: new URL(fixture.address).origin,
        });
        try {
          const prompt = promptFor(card, trial.cwd, fixture.address, browser);
          const reply = await trial.run(prompt, {
            mcp: { ...browserMcp(browser.url), approveTools: true },
            readOnly: false,
            tools: ["Read", "Glob", "Grep", "Edit", "Write"],
          });
          return verdict(trial.cwd, reply, feature, fixture.observed);
        } finally {
          browser.close();
        }
      } finally {
        await fixture.close();
      }
    },
  }),
);
