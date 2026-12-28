// One turn of the builder on a card's branch, in its working copy: the
// latest main brought in first (a clash goes to the builder to settle), the
// same conversation told to carry on when it stops halfway, and whatever it
// left committed through the repository's own git hooks, so a question or a
// review continues from it. What the hooks refuse goes back to the same
// conversation: the checks ran before Try it wrote, so nothing else would
// see it until the pull request. Nothing is pushed here: only work whose checks
// pass goes where the code lives (jobs.ts). Claude's usage limit ends the
// turn as a pause; Claude out of reach (a lookup that failed after the
// computer slept) is waited out a few times in the same conversation, then
// it is a pause too.

import { randomUUID } from "node:crypto";

import { type Claude, type Mcp, whereOf } from "@software-factory/core";

import { browserLimitNote } from "../../../kobble/browser-limit.ts";
import { headOf } from "../../../push.ts";
import { commitTurn } from "./branches.ts";
import { stopLeftoversIn } from "./leftovers.ts";
import { branchOf } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { answerOf } from "./answer.ts";
import type { StepTools } from "./step-tools.ts";
import type { Answer } from "./line-tools.ts";
import { clashPrompt, DONE_AGAIN, goAhead, hooksRefused } from "./prompts.ts";
import { linkRepositoryFiles, ownerAsk } from "./protocol.ts";
import { interpretersHere, shellNote } from "./shell-note.ts";
import { retryingUnreachable } from "./retry-unreachable.ts";
import { pauseOn } from "./usage-limit.ts";

export type BuildCopy = {
  path: string;
  prepareSharedBranch: (branch: string) => Promise<void>;
  // Where the branch is checked out outside the factory's own copies; none
  // when it is not.
  heldElsewhere: (branch: string) => Promise<string | null>;
  // Whether the branch has work of its own, all on the latest main.
  workOnMain: (branch: string) => Promise<boolean>;
  // An older Kobble's folder on the branch in which a program still runs.
  busyFolder?: (branch: string) => Promise<string | null>;
  // The latest main merged in: the files that clash, none when it went in.
  bringInMain: () => Promise<string[]>;
  clashing: () => Promise<string[]>;
  abortMerge: () => Promise<void>;
};

export type TurnOptions = {
  claude: Claude;
  copy: BuildCopy;
  card: BoardCard;
  prompt: string;
  onActivity: (line: string) => void;
  model: string | undefined;
  timeLimitMs: number;
  // Where the code lives: the copy must push there, and files are linked
  // there.
  host: Pick<CodeHost, "originProblem" | "fileLink">;
  now: Date;
  // Its own browser, its only MCP server, so it never gets the person's
  // (their Claude Code's plugins and their browser profile).
  browser?: Mcp | null;
  // The phone simulator's tool, when the step tries a phone app.
  phone?: Mcp | null;
  // What is written before the turn's work is committed.
  beforeCommit?: () => void;
  // The session's tools, `done` and `ask` among them (step-tools.ts).
  tools: StepTools;
  // The conversation it goes on in (one per job on the build line); none:
  // a new one.
  conversation?: { id: string; resume: boolean };
  // The build line prepared the copy and brought main in (its sync step):
  // the turn takes the copy as it is, a merge it left to settle included.
  prepared?: boolean;
  // With a prepared copy, the files its merge of main left clashing: the
  // turn settles them, and what it leaves clashing stops the card.
  clashes?: string[];
  // What its session is told about the copy (copy-env.ts).
  env?: Record<string, string>;
  // How long to wait before each new try when Claude cannot be reached.
  unreachableWaitsMs?: number[];
};

// Times a turn that ended without its word is told to carry on.
const NUDGES = 2;

// A turn that ends without its word stopped halfway or forgot: the same
// conversation goes on.
async function ran<R extends { ok: boolean }>(
  tools: StepTools,
  turn: (text: string, resume: boolean) => Promise<R>,
  first: R,
): Promise<R> {
  let result = first;
  for (let n = 1; result.ok && !tools.ended() && n <= NUDGES; n++)
    result = await turn(DONE_AGAIN, true);
  return result;
}

export async function builderTurn(options: TurnOptions): Promise<Answer> {
  const { copy, card } = options;
  const branch = branchOf(card.number);
  if (!options.prepared) await copy.prepareSharedBranch(branch);
  // Pushed elsewhere, the work never reaches the board: said before any
  // session is spent on it.
  const elsewhere = await options.host.originProblem(copy.path);
  if (elsewhere) return { status: "setup", text: elsewhere };
  const main = await withMain(options);
  const { clashes } = main;
  // Every turn's prompt ends with what its shell allows (shell-note.ts).
  const prompt = `${main.prompt}\n\n${shellNote(await interpretersHere())}`;
  const { id, resume } = options.conversation ?? {
    id: randomUUID(),
    resume: false,
  };
  const turn = retryingUnreachable(
    (text, again, answering) => runIn(options, id, text, again, answering),
    resume,
    options.onActivity,
    options.unreachableWaitsMs,
    whereOf(copy.path),
  );
  let result = await ran(options.tools, turn, await turn(prompt, resume));
  result = await oneMoreGo(copy, clashes, result, turn);
  await stopLeftoversIn(copy.path, options.onActivity);
  const left = await leftClashing(copy, clashes, result.ok);
  options.beforeCommit?.();
  const refused = await commitTurn(copy.path, card, options.onActivity);
  if (refused && !left && isFinished(options.tools, result))
    result = await fixRefused(options, turn, refused);
  if (!result.ok) pauseOn(result.error, options.now);
  const ended = () => answerOf(options.tools.ended(), copy.path, card.number);
  if (left) return unsettled(left, ended());
  if (!result.ok)
    return {
      status: "failed",
      text: `The build stopped: ${result.error ?? "Claude Code stopped"}.`,
    };
  const answer = ended();
  return {
    ...answer,
    text: await linkedIn(options.host, copy.path, answer.text),
  };
}

// Whether the turn ended well, with its word: one that stopped to ask a
// person, or did not finish, is left as it is.
function isFinished(tools: StepTools, result: { ok: boolean }): boolean {
  const word = tools.ended()?.word;
  return result.ok && word !== undefined && word !== "ask";
}

// One more go for work the git hooks refused to commit, in the same
// conversation; what they still refuse is left for the checks to report.
async function fixRefused<R extends { ok: boolean }>(
  options: TurnOptions,
  turn: (text: string, again: boolean) => Promise<R>,
  refused: string,
): Promise<R> {
  const { copy, card, onActivity } = options;
  const result = await turn(hooksRefused(refused), true);
  await stopLeftoversIn(copy.path, onActivity);
  options.beforeCommit?.();
  await commitTurn(copy.path, card, onActivity);
  return result;
}

// The files an answer names, linked in the commit the turn ended on (what
// it left is committed by now): later commits go on top of it, so it stays
// on the pushed branch, and still opens once the branch is deleted. A copy
// with no commit yet has nothing to link to: the paths stay as written.
async function linkedIn(
  host: Pick<CodeHost, "fileLink">,
  folder: string,
  text: string,
): Promise<string> {
  const commit = await headOf(folder).catch(() => null);
  return commit
    ? linkRepositoryFiles(text, (path) => host.fileLink(commit, path))
    : text;
}

// One run of Claude Code in the card's copy, in the conversation `id`; a
// new conversation hears the go-ahead first. Its Claude Code ends with its
// answer, and what it started with it (warm.ts): kept open, it went on
// working in the copy, running the product's verify while the checks step
// ran it too (issue #406). The next run continues the same conversation.
function runIn(
  options: TurnOptions,
  id: string,
  prompt: string,
  resume: boolean,
  onAnswering: () => void,
) {
  return options.claude.run({
    agent: "builder",
    cwd: options.copy.path,
    prompt: [
      resume ? prompt : `${goAhead(options.card.number)}\n\n${prompt}`,
      "End by calling `done` or `ask` (from the `factory` MCP server).",
      options.browser
        ? `Use the factory-provided \`browser\` MCP for all browser work. It is already headless and isolated to this card. Do not start another Playwright MCP server or open a visible browser. ${browserLimitNote()}`
        : undefined,
    ]
      .filter(Boolean)
      .join("\n\n"),
    readOnly: false,
    ownFolder: options.copy.path,
    session: { id, resume },
    once: true,
    timeLimitMs: options.timeLimitMs,
    onActivity: (line) => {
      onAnswering();
      options.onActivity(line);
    },
    ...(options.model ? { model: options.model } : {}),
    ...mcpsOf(options),
    codexFullAccess: true,
    ...(options.env ? { env: options.env } : {}),
  });
}

// The latest main brought in first (unless the line's sync step did): the
// files that clash, and the prompt that names them.
async function withMain(
  options: TurnOptions,
): Promise<{ clashes: string[]; prompt: string }> {
  if (options.prepared)
    return { clashes: options.clashes ?? [], prompt: options.prompt };
  const clashes = await options.copy.bringInMain();
  if (clashes.length === 0) return { clashes, prompt: options.prompt };
  options.onActivity(`Bringing main in: ${clashes.join(", ")} clash`);
  return { clashes, prompt: `${options.prompt}\n\n${clashPrompt(clashes)}` };
}

// Files left clashing get one more go in the same conversation before the
// owner is asked.
async function oneMoreGo<R extends { ok: boolean }>(
  copy: BuildCopy,
  clashes: string[],
  result: R,
  turn: (text: string, again: boolean) => Promise<R>,
): Promise<R> {
  if (!result.ok || clashes.length === 0) return result;
  const left = await copy.clashing();
  return left.length > 0 ? await turn(stillClashing(left), true) : result;
}

// What still clashes after the turn, for its one more go.
function stillClashing(files: string[]): string {
  const named = files.map((file) => "`" + file + "`").join(", ");
  return `These files still clash with main: ${named}. Settle each one keeping what both sides meant, commit the merge, then call \`done\` again.`;
}

// A clash the builder did not settle: the merge is given up, and the files
// still clashing are returned. A run that failed (tried: false) never worked
// on the clash: the merge is given up without a question, and the run's
// failure says what happened.
async function leftClashing(
  copy: BuildCopy,
  clashes: string[],
  tried: boolean,
): Promise<string[] | null> {
  if (clashes.length === 0) return null;
  const left = await copy.clashing();
  if (left.length === 0) return null;
  await copy.abortMerge();
  return tried ? left : null;
}

// The owner is asked how the two sides go together: with the agent's own
// question when it asked one, else in general words.
function unsettled(files: string[], answer: Answer): Answer {
  const named = files.map((file) => "`" + file + "`").join(", ");
  const clashed = `Bringing the latest main into this branch clashed in ${named}`;
  return {
    status: "blocked",
    text: ownerAsk(answer.text)
      ? `${clashed}.\n\n${answer.text}`
      : `${clashed}, and the builder could not settle it. Say how the two sides should go together, or settle it on the branch.`,
  };
}

// The session's MCP servers: its browser and the factory's tools.
function mcpsOf(options: TurnOptions): { mcp?: Mcp; alsoMcp?: Mcp[] } {
  const servers = [options.browser, options.phone, options.tools.mcp];
  const [first, ...rest] = servers.filter(
    (one): one is Mcp => one !== null && one !== undefined,
  );
  return first ? { mcp: first, ...(rest.length ? { alsoMcp: rest } : {}) } : {};
}
