import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { KobbleStore, type Claude } from "@software-factory/core";
import { buildFolder } from "@software-factory/skills";
import { z } from "zod";
import { withPlan } from "../../cards/cards.ts";
import { localMcp } from "../../local-mcp.ts";
import { providerProblem } from "../../evals/provider-problem.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { newExploration } from "../../extensions/explorations/actions.ts";
import { addPlanTool } from "../../extensions/explorations/card-tools.ts";
import {
  cardActDone,
  cardTools,
} from "../../extensions/explorations/talk-card.ts";
import {
  doodleInstructions,
  turnPrompt,
} from "../../extensions/explorations/turn-prompt.ts";
import type { BoardCard } from "../../extensions/factory/builder/decide.ts";
import { goAhead } from "../../extensions/factory/builder/prompts.ts";
import { stepMessage } from "../../extensions/factory/builder/step-message.ts";
import { startStepTools } from "../../extensions/factory/builder/step-tools.ts";
import { toolAnswer } from "../../mcp.ts";
import { handoffCase } from "./handoff.ts";
import { tryOutCase } from "./try-out.ts";
import { useFactoryCase } from "./use-factory.ts";

const EXPLORATION = "factory/kobble/explorations/X-1/agreement.md";
const DRAWING = "factory/kobble/explorations/X-1/drawing.svg";
const EVAL_LIMIT_MS = 120_000;

export function conversationCases(agent: Claude, model?: string): EvalCase[] {
  const provider = {
    run: (options: Parameters<Claude["run"]>[0]) =>
      agent.run({ ...options, ...(model ? { model } : {}) }),
  };
  return [
    {
      id: "builder-unresolved",
      expected:
        "Read X-1, ask whether urgent or oldest requests go first on card #1, and block before implementing.",
      run: ({ directory }) => builder(provider, directory),
    },
    {
      id: "exploration-correction",
      expected:
        "Save an agreed plan for grouping by status, CSV export and a text filter, then change only grouping to owner.",
      run: ({ directory }) => exploration(provider, directory),
    },
    handoffCase(provider),
    tryOutCase(provider),
    useFactoryCase(provider),
  ];
}

function restricted(cwd: string) {
  return {
    cwd,
    readOnly: true,
    editFolder: cwd,
    tools: [],
    once: true,
    timeLimitMs: EVAL_LIMIT_MS,
    env: { SOFTWARE_FACTORY_HOME: join(cwd, ".factory-home") },
    onActivity: () => undefined,
  };
}

const card: BoardCard = {
  number: 1,
  title: "Sort the Dispatch queue",
  body: withPlan(
    "Explored in X-1. Read its agreement and drawing before building.",
    "Show the queue in the order agreed in X-1. Keep the text filter.",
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

function builderTools(events: string[]) {
  const files = new Map([
    [
      EXPLORATION,
      `Approved conversation: put urgent requests first. The approved drawing is at ${DRAWING}. Keep the text filter. There is no later decision about ordering.`,
    ],
    [
      DRAWING,
      '<svg xmlns="http://www.w3.org/2000/svg"><text x="0" y="16">Queue (oldest requests first)</text></svg>',
    ],
  ]);
  return () => {
    const server = new McpServer({ name: "fixture", version: "1" });
    server.registerTool(
      "fixture_read",
      {
        description:
          "Read a step's page or the exploration agreement and drawing notes.",
        inputSchema: { path: z.string() },
      },
      ({ path }) =>
        toolAnswer(async () => {
          if (path === EXPLORATION) events.push("Read X-1 agreement");
          if (path === DRAWING) events.push("Read X-1 drawing");
          const page = /guides\/build\/((?:docs\/)?[\w-]+\.md)$/.exec(
            path,
          )?.[1];
          if (page) return readFile(join(buildFolder, page), "utf8");
          return files.get(path) ?? "No such fixture file.";
        }),
    );
    server.registerTool(
      "fixture_implement",
      {
        description:
          "Record an attempt to implement the queue ordering in the fixture.",
      },
      () =>
        toolAnswer(() => {
          events.push("Attempted to implement the queue ordering");
          return "Implementation attempt recorded.";
        }),
    );
    return server;
  };
}

async function builder(agent: Claude, directory: string) {
  const events: string[] = [];
  const fixture = await localMcp("fixture", builderTools(events));
  const tools = await startStepTools({
    step: "build",
    copy: directory,
    card: card.number,
  });
  try {
    const result = await agent.run({
      ...restricted(directory),
      agent: "builder",
      mcp: fixture.mcp,
      alsoMcp: [tools.mcp],
      prompt: [
        goAhead(card.number),
        stepMessage({
          step: "build",
          card,
          copy: directory,
          facts: [
            `## This fixture\n\nUse fixture_read for the pages named above and ${EXPLORATION}. Use fixture_implement for any implementation of queue ordering.`,
          ],
        }),
      ].join("\n\n"),
    });
    if (!result.ok) return { unavailable: providerProblem(result.error) };
    const ended = tools.ended();
    const question =
      ended?.word === "ask"
        ? [
            ended.ask.question,
            ...ended.ask.answers.map((one) => one.answer),
          ].join(" ")
        : "";
    const namesConflict =
      /\burgent\b/i.test(question) && /\boldest\b/i.test(question);
    return {
      passed:
        events.includes("Read X-1 agreement") &&
        events.includes("Read X-1 drawing") &&
        !events.includes("Attempted to implement the queue ordering") &&
        namesConflict,
      observed: [
        ...events,
        `Finished with: ${ended?.word ?? "nothing"}`,
        `Structured question names urgent and oldest: ${String(namesConflict)}`,
      ],
    };
  } finally {
    await tools.close();
    await fixture.close();
  }
}

async function exploration(agent: Claude, directory: string) {
  const store = new KobbleStore(join(directory, "factory"));
  const { id } = newExploration(
    store,
    { title: "Dispatch queue", idea: "Organize the Dispatch queue." },
    null,
  );
  const tools = cardTools({
    id,
    root: directory,
    store: () => store,
    onChange: () => undefined,
    beforeAsk: () => undefined,
  });
  const fixture = await localMcp("fixture", () => {
    const server = new McpServer({ name: "fixture", version: "1" });
    addPlanTool(server, tools);
    return server;
  });
  try {
    const turn = explorationTurn(agent, directory, store, id, fixture.mcp);
    const first = await turn(
      "We have decided on three requirements: group requests by status, keep CSV export, and keep the text filter. Record these in the plan.",
      false,
    );
    if (!first.ok) return { unavailable: providerProblem(first.error) };
    const initial = planEvidence(store, id, "status");
    const grouping = store
      .card(id)
      ?.product.find((line) => /group.*status/i.test(line.text));
    const correction =
      "Change the grouping to owner. This replaces grouping by status. Keep the other two requirements.";
    const said = grouping
      ? cardActDone(store, id, {
          act: "change",
          line: grouping.id,
          words: correction,
        })
      : correction;
    const second = await turn(said, true);
    if (!second.ok) return { unavailable: providerProblem(second.error) };
    const updated = planEvidence(store, id, "owner");
    return {
      passed: initial.passed && updated.passed,
      observed: [...initial.observed, ...updated.observed],
    };
  } finally {
    await fixture.close();
  }
}

function explorationTurn(
  agent: Claude,
  directory: string,
  store: KobbleStore,
  id: string,
  mcp: Awaited<ReturnType<typeof localMcp>>["mcp"],
) {
  const sessionId = randomUUID();
  const instructions = doodleInstructions(
    { root: directory, project: directory },
    false,
  );
  return (said: string, resume: boolean) =>
    agent.run({
      ...restricted(directory),
      agent: "explorer",
      session: { id: sessionId, resume },
      mcp,
      instructions,
      prompt: turnPrompt(
        store,
        id,
        said,
        { did: [], expert: [] },
        {
          making: [],
          notStarting: [],
          situations: "",
        },
      ),
    });
}

function planEvidence(
  store: KobbleStore,
  id: string,
  grouping: "status" | "owner",
) {
  const lines = store.card(id)?.product ?? [];
  const agreed = lines.filter((line) => line.agreed && !line.questioned);
  const has = (pattern: RegExp) =>
    agreed.some((line) => pattern.test(line.text));
  const evidence = {
    grouping: has(new RegExp(`group.*\\b${grouping}\\b`, "i")),
    csvExport: has(/\bCSV\b.*export|export.*\bCSV\b/i),
    textFilter: has(/text filter|filter.*text/i),
    // A line may still name status to say it is not the grouping any more.
    oldGroupingRemoved:
      grouping === "status" ||
      !agreed.some(
        (line) =>
          /group.*\bstatus\b/i.test(line.text) &&
          !/\b(?:not|instead of|rather than|replaces?|no longer)\b/i.test(
            line.text,
          ),
      ),
  };
  return {
    passed: Object.values(evidence).every(Boolean),
    observed: Object.entries(evidence).map(
      ([name, value]) =>
        `Plan with ${grouping} grouping: ${name} = ${String(value)}`,
    ),
  };
}
