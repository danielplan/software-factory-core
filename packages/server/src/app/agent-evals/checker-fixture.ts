// What a Try it eval starts from: the made-up card, what its page held
// before, and the first message the factory gives the step.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Claude } from "@software-factory/core";
import { DRAWING, SHOT } from "../../evals/checker-files.ts";
import { ROW } from "../../evals/checker-product.ts";
import type { BoardCard } from "../../extensions/factory/builder/decide.ts";
import {
  pageOf,
  pageText,
  writePage,
} from "../../extensions/factory/builder/page-file.ts";
import { goAhead } from "../../extensions/factory/builder/prompts.ts";
import { stepMessage } from "../../extensions/factory/builder/step-message.ts";
import {
  type Ended,
  startStepTools,
} from "../../extensions/factory/builder/step-tools.ts";
import type { Page } from "../../page-view.ts";
import { allKits } from "@software-factory/kits";

export function fixtureCard(title: string, body: string): BoardCard {
  return {
    number: 1,
    title,
    body,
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

// `notes` is what the card's page holds before Try it.
export async function writeFixture(
  directory: string,
  card: BoardCard,
  notes = "",
) {
  for (const folder of [
    "factory/runs",
    "factory/kobble/explorations/X-1/pictures",
  ])
    await mkdir(join(directory, folder), { recursive: true });
  if (notes) writePage(directory, card.number, notes);
  if (card.body.includes("Explored in X-1")) {
    await writeFile(
      join(directory, DRAWING),
      `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="100">
<text x="12" y="24">Work queue</text><text x="12" y="58">${ROW}</text></svg>`,
    );
  }
}

export function checkPrompt(
  card: BoardCard,
  url: string,
  directory: string,
  { shots = [SHOT] } = {},
): string {
  const controls = [
    "## This fixture",
    "This fixture's card is included above and its branch change is limited to the promised behavior.",
    "The code host and git commands are replaced by the supplied card. Use fixture_read for the pages named above.",
    `Dispatch desk is already started for you at ${url}`,
    `Use ${shots.map((shot) => join(directory, shot)).join(" and ")} for your screenshots.`,
  ].join("\n");
  const message = stepMessage({
    step: "try",
    card,
    copy: directory,
    available: { kits: allKits, extensions: [] },
    facts: [controls],
  });
  return `${goAhead(card.number)}\n\n${message}`;
}

// What Try it left: how its session ended, and the card's page.
export type Tried = { ended: Ended | null; page: Page; text: string };

// One turn on the fixture, with only its own tools.
export async function runChecker(
  agent: Claude,
  run: {
    model: string | undefined;
    directory: string;
    prompt: string;
    mcp: NonNullable<Parameters<Claude["run"]>[0]["mcp"]>;
    timeLimitMs: number;
  },
) {
  const { model, directory, prompt, mcp, timeLimitMs } = run;
  const tools = await startStepTools({ step: "try", copy: directory, card: 1 });
  try {
    const result = await agent.run({
      agent: "builder",
      cwd: directory,
      prompt,
      readOnly: true,
      editFolder: directory,
      tools: [],
      once: true,
      timeLimitMs,
      ...(model ? { model } : {}),
      onActivity: () => undefined,
      mcp,
      alsoMcp: [tools.mcp],
    });
    const tried: Tried = {
      ended: tools.ended(),
      page: pageOf(directory, 1),
      text: pageText(directory, 1),
    };
    return { result, tried };
  } finally {
    await tools.close();
  }
}
