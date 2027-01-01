import { join } from "node:path";

import { FACTORY_FOLDER, loadFactory } from "@software-factory/core";

import {
  cardExplorations,
  explorationFolder,
  explorationsSection,
} from "../../../cards/explorations.ts";
import {
  cardPictures,
  pictureFolder,
  picturesSection,
} from "../../../cards/pictures.ts";
import { browserMcp } from "../../../kobble/browser.ts";
import { turnPhone } from "../phone/step.ts";
import { guidesFor, withGuides } from "../../../extension-guides.ts";
import type { Answer, Conversation } from "./line-tools.ts";
import {
  browserMissing,
  turnBrowser,
  withScreenshots,
} from "./copy-products.ts";
import {
  builderEnvOf,
  withMissingSettings,
  withPortSettings,
} from "./copy-settings.ts";
import { prepareCopyTools } from "./copy-tools.ts";
import { columnOf, demoColumns } from "./card-column.ts";
import type { BoardCard } from "./decide.ts";
import type { StepNeeds } from "./step-needs.ts";
import type { Holds } from "./holds.ts";
import type { JobsOptions } from "./jobs-options.ts";
import { type Database, databaseOf } from "./database-kind.ts";
import { writeUntestedDatabase } from "./page-file.ts";
import { type StepKind, type StepTools, startStepTools } from "./step-tools.ts";
import { tryItOf } from "./copy-stand-ins.ts";
import { type BuildCopy, builderTurn } from "./turn.ts";

const DEFAULT_TURN_LIMIT = 3 * 60 * 60_000;

type AgentTurn = {
  card: BoardCard;
  at: { build: () => Promise<BuildCopy> };
  prompt: string;
  onActivity: (line: string) => void;
  conversation: Conversation;
  clashes: string[] | undefined;
  // The browser it needs, its env, the phone app and the apps started for it.
  needs: StepNeeds | undefined;
  // Which step the session is, for the words it may end with.
  step: StepKind;
};

export async function buildAgent(
  options: JobsOptions,
  holds: Holds,
  turn: AgentTurn,
): Promise<Answer> {
  const { card, at, prompt, onActivity } = turn;
  const copy = await at.build();
  const setup = options.project
    ? await prepareCopyTools(options.project, copy.path, onActivity)
    : { ok: true as const, guide: "" };
  if (!setup.ok) return { status: "setup", text: setup.problem };
  const opened = await turnBrowser(options, copy.path, onActivity);
  // A turn that must look at a page does not run without one (#606).
  const missing = browserMissing(opened, turn.needs?.browser ?? false);
  if (missing) return missing;
  const told = await toldOf(options, card, copy.path, [prompt, setup.guide]);
  // Paused meanwhile: the session ends now, and the turn commits what it
  // left before the job stops.
  const tools = await toolsFor(options, turn, copy.path, opened);
  const phone = await phoneFor(options, turn, copy.path);
  const id = turn.conversation.id;
  const stop = (why: string) => options.claude.interrupt?.(id, why);
  try {
    return await holds.turn(card.number, stop, (stopped) =>
      builderTurn({
        claude: options.claude,
        stopped,
        copy,
        card,
        prompt: withGuides(
          withScreenshots(told, copy.path, card.number, opened),
          guidesFor(copy.path, options.available, "builder"),
        ),
        onActivity,
        model: options.model?.(),
        timeLimitMs: options.timeLimitMs ?? DEFAULT_TURN_LIMIT,
        host: options.codeHost,
        now: options.now?.() ?? new Date(),
        browser: opened.browser ? browserMcp(opened.browser) : null,
        tools,
        ...(turn.needs?.during ? { during: turn.needs.during } : {}),
        phone: phone.mcp,
        beforeCommit: () => {
          phone.note();
          noteDatabase(copy.path, card.number, tools);
        },
        env: {
          ...builderEnvOf(copy.path, options.available),
          ...turn.needs?.env,
        },
        conversation: turn.conversation,
        prepared: true,
        ...(turn.needs?.readOnly ? { readOnly: true } : {}),
        clashes: turn.clashes ?? [],
      }),
    );
  } finally {
    opened.browser?.close();
    await phone.close();
    await tools.close();
  }
}

// The session's own tools (step-tools.ts), with what they may wait for.
const toolsFor = (
  { available, boards, cards, wait }: JobsOptions,
  { step, card, needs, onActivity }: AgentTurn,
  copy: string,
  opened: Awaited<ReturnType<typeof turnBrowser>>,
) =>
  startStepTools({
    step,
    ...(needs?.report ? { report: needs.report } : {}),
    ...(needs?.testProjects ? { testProjects: needs.testProjects } : {}),
    copy,
    card: card.number,
    onActivity,
    ...(opened.browser?.watch ? { watch: opened.browser.watch } : {}),
    column: (number) => columnOf(cards, number),
    ...(boards ? { demoColumn: demoColumns(copy, boards) } : {}),
    apps: needs?.apps ?? (() => []),
    situations: tryItOf(copy, available).length > 0,
    databaseOf: (product) => databaseIn(copy, available, product),
    ...(wait ? { wait } : {}),
  });

// The database the project uses, or the one product's.
function databaseIn(
  copy: string,
  available: JobsOptions["available"],
  id: string | undefined,
): Database | { problem: string } {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  const all = "problem" in loaded ? [] : loaded.products;
  const products = id ? all.filter((one) => one.id === id) : all;
  return databaseOf([
    ...(id ? [] : [copy]),
    ...products.flatMap((one) => [one.folder, one.home]),
  ]);
}

// What the step's page says about its test database: a step that asked for
// none leaves what an earlier one said.
function noteDatabase(copy: string, card: number, tools: StepTools): void {
  const { asked, problem } = tools.database();
  if (asked) writeUntestedDatabase(copy, card, problem);
}

const phoneFor = (
  { phones }: JobsOptions,
  { card, needs, onActivity }: AgentTurn,
  copy: string,
) =>
  turnPhone({
    phones,
    need: needs?.phone,
    copy,
    card: card.number,
    onActivity,
  });

// What the turn is told: its task, with the card's explorations, drawings and
// screenshots saved where the session reads them, its copy's port settings
// and the settings files it lacks.
async function toldOf(
  { cards, project, available }: JobsOptions,
  card: BoardCard,
  copy: string,
  [prompt, guide]: string[],
): Promise<string> {
  const { number, body, thread: comments } = card;
  const found = project
    ? await cardPictures(
        cards,
        project,
        { number, body, comments },
        pictureFolder(copy, number),
      ).catch(() => [])
    : [];
  const texts = [body, ...comments.map((one) => one.body)];
  const explored = project
    ? cardExplorations(project, copy, texts, explorationFolder(copy))
    : [];
  const parts = [
    prompt,
    explorationsSection(explored),
    picturesSection(found),
    guide,
  ].filter(Boolean);
  const told = withPortSettings(parts.join("\n\n"), copy, available);
  return await withMissingSettings(told, copy, available);
}
