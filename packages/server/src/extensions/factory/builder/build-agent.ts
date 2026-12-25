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
import type { Ending } from "./endings.ts";
import type { Holds } from "./holds.ts";
import type { JobsOptions } from "./jobs-options.ts";
import type { BugCheck } from "./check-result.ts";
import { startFinish } from "./finish-tool.ts";
import { type BuildCopy, builderTurn } from "./turn.ts";

const DEFAULT_TURN_LIMIT = 3 * 60 * 60_000;

type AgentTurn = {
  card: BoardCard;
  at: { build: () => Promise<BuildCopy> };
  prompt: string;
  onActivity: (line: string) => void;
  conversation: Conversation;
  clashes: string[] | undefined;
  needsBrowser: boolean;
  // How the session may end (endings.ts).
  ending: Ending;
  env?: Record<string, string>;
  // What the builder did not prove: the check's finish answers each.
  doubts?: string[];
  // The check of a bug (finish.ts).
  bug?: BugCheck;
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
  const missing = browserMissing(opened, turn.needsBrowser);
  if (missing) return missing;
  const { available } = options;
  const told = await toldOf(options, card, copy.path, [prompt, setup.guide]);
  // Paused meanwhile: the session ends now, and the turn commits what it
  // left before the job stops.
  const finish = await startFinish({
    ending: turn.ending,
    copy: copy.path,
    ...(turn.doubts ? { doubts: turn.doubts } : {}),
    ...(turn.bug ? { bug: turn.bug } : {}),
  });
  const stop = () => options.claude.interrupt?.(turn.conversation.id);
  try {
    return await holds.turn(card.number, stop, () =>
      builderTurn({
        claude: options.claude,
        copy,
        card,
        prompt: withGuides(
          withScreenshots(told, copy.path, card.number, opened),
          guidesFor(copy.path, available, "builder"),
        ),
        onActivity,
        model: options.model?.(),
        timeLimitMs: options.timeLimitMs ?? DEFAULT_TURN_LIMIT,
        host: options.codeHost,
        now: options.now?.() ?? new Date(),
        browser: opened.browser ? browserMcp(opened.browser.url) : null,
        finish,
        env: { ...builderEnvOf(copy.path, available), ...turn.env },
        conversation: turn.conversation,
        prepared: true,
        clashes: turn.clashes ?? [],
      }),
    );
  } finally {
    opened.browser?.close();
    await finish.close();
  }
}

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
