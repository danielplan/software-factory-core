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
import { builderEnvOf, withMissingSettings } from "./copy-settings.ts";
import { prepareCopyTools } from "./copy-tools.ts";
import type { BoardCard } from "./decide.ts";
import type { StepNeeds } from "./step-needs.ts";
import type { Holds } from "./holds.ts";
import type { JobsOptions } from "./jobs-options.ts";
import { type StepKind, startStepTools } from "./step-tools.ts";
import { tryItOf } from "./copy-stand-ins.ts";
import { type BuildCopy, builderTurn } from "./turn.ts";

const DEFAULT_TURN_LIMIT = 3 * 60 * 60_000;

// The board's columns as a person names them (wait_for).
const COLUMNS = {
  backlog: "Backlog",
  todo: "To do",
  doing: "Building",
  review: "Review",
  done: "Done",
};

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
    return await holds.turn(card.number, stop, () =>
      builderTurn({
        claude: options.claude,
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
        phone: phone.mcp,
        beforeCommit: phone.note,
        env: {
          ...builderEnvOf(copy.path, options.available),
          ...turn.needs?.env,
        },
        conversation: turn.conversation,
        prepared: true,
        clashes: turn.clashes ?? [],
      }),
    );
  } finally {
    opened.browser?.close();
    await phone.close();
    await tools.close();
  }
}

// The step's own tools (step-tools.ts), with what they may wait for.
const toolsFor = (
  options: JobsOptions,
  { step, card, needs }: AgentTurn,
  copy: string,
  opened: Awaited<ReturnType<typeof turnBrowser>>,
) =>
  startStepTools({
    step,
    copy,
    card: card.number,
    ...(opened.browser?.look ? { look: opened.browser.look } : {}),
    column: async (number) =>
      COLUMNS[(await options.cards.show(number)).stage ?? "backlog"],
    apps: needs?.apps ?? (() => []),
    situations: tryItOf(copy, options.available).length > 0,
    ...(options.wait ? { wait: options.wait } : {}),
  });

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
// screenshots saved where the session reads them, and the settings its copy
// lacks.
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
  return await withMissingSettings(parts.join("\n\n"), copy, available);
}
