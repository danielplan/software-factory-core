// What a feature-check eval starts from: the made-up card, the copy's
// skills and run file, and the prompt the factory gives the checker.

import { cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Claude } from "@software-factory/core";
import { skillsFolder } from "@software-factory/skills";
import { DRAWING, RUN, SHOT } from "../../evals/checker-files.ts";
import { ROW } from "../../evals/checker-product.ts";
import type { BoardCard } from "../../extensions/factory/builder/decide.ts";
import {
  goAhead,
  stepPrompt,
} from "../../extensions/factory/builder/prompts.ts";
import { startFinish } from "../../extensions/factory/builder/finish-tool.ts";
import { FACTORY_FLOW } from "../../extensions/factory/flow-steps.ts";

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

// `notes` is what the run file says under the card.
export async function writeFixture(
  directory: string,
  card: BoardCard,
  notes = "## Reach\n\nOnly the Dispatch desk page.",
) {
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
    `# ${card.title}\n\n${card.body}\n\n${notes}\n`,
  );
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
  { again = false, shots = [SHOT] } = {},
): string {
  const step = FACTORY_FLOW.find(
    (candidate) => candidate.id === "check-feature",
  );
  if (!step) throw new Error("Missing feature checker step");
  const controls = [
    "This fixture's card is included below and its branch change is limited to the promised behavior.",
    "The code host and git commands are replaced by the supplied card and local run file. Leave your notes in the run file.",
    `Use fixture_read for .claude/skills/factory/board.md, .claude/skills/check-feature/SKILL.md, their linked guides, and ${RUN}. Use fixture_result to save your notes.`,
    `Dispatch desk is already started for this check at ${url}`,
    `Use ${shots.map((shot) => join(directory, shot)).join(" and ")} for screenshot evidence.`,
  ].join("\n");
  return `${goAhead(card.number)}\n\n${controls}\n\n${stepPrompt(card, step, null, { own: true, again, ending: "check" })}`;
}

// One checker's turn on the fixture, with only its own tools, and how it
// finished (null when it did not).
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
  const finish = await startFinish({ ending: "check", copy: directory });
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
      alsoMcp: [finish.mcp],
    });
    return { result, ended: finish.taken() };
  } finally {
    await finish.close();
  }
}
