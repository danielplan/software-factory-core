// What a step that tries the product is told about its copy's products:
// each one's start command, its folder and the address it answers at, as
// the factory starts them. Without it the feature check went looking
// through the factory's settings and the computer's programs and ports,
// and was refused (#381).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { beforeAnswer } from "../../../extension-guides.ts";
import type { Browser, BrowserWish } from "../../../kobble/browser.ts";
import type { BoardCard } from "./decide.ts";
import { stepPrompt } from "./prompts.ts";
import {
  copyParts,
  ScreensDidNotStart,
  standInsOf,
  type Started,
  withCopyProducts,
} from "./copy-servers.ts";
import {
  addressOf,
  type Available,
  FACTORY_FOLDER,
} from "@software-factory/core";

// The products the factory starts, said for the copy, on the copy's own
// ports (copy-servers.ts); those it `started` for the step with where they
// answer. "" when it has none or its factory
// cannot be read.
export function productsSection(
  copy: string,
  available: Available,
  started: Started[] = [],
): string {
  const root = join(copy, FACTORY_FOLDER);
  const parts = copyParts(copy, available);
  const lines = parts
    .filter((part) => part.area === "products" && part.run)
    .map((part) => {
      const name = `**${part.name}** (\`${part.id}\`)`;
      const now = started.find((one) => one.id === part.id);
      if (now)
        return `- ${name}: running at ${now.address}, started by the factory from your copy`;
      const folder = relative(copy, resolve(root, part.folder ?? ".")) || ".";
      const command = `\`${(part.run ?? []).join(" ")}\` in \`${folder}\``;
      const address = addressOf(part, parts, root);
      const at = address ? `, at ${address}` : "";
      const first = part.dependsOn.map((id) => "`" + id + "`").join(", ");
      const needs = first ? `; start ${first} first` : "";
      return `- ${name}: ${command}${at}${needs}`;
    });
  if (lines.length === 0) return "";
  const intro =
    started.length > 0
      ? "The factory started your copy's products with a screen for this step, on your copy's own ports, and stops them when your step ends: open them in your browser at the addresses below. Never start them yourself: nothing you start keeps running after its command ends."
      : "Nothing of your copy runs when your step starts. A command you run ends with your command: nothing keeps running in the background.";
  return `## Your copy's products

${intro} These are the addresses: never read the factory's settings or list the computer's programs and ports to find them.

${lines.join("\n")}
${standInsSection(copy, available, started)}
An address not listed here (the owner's app at its usual port, another card's) is not your copy's: do not check the feature there; say in the Result what you could not try and why.`;
}

// The stand-ins the factory switched on for the step, said with what they
// stand in for, so a flow behind an AI service or the code host is clicked
// through against them. "" when the step has none running.
function standInsSection(
  copy: string,
  available: Available,
  started: Started[],
): string {
  const running = standInsOf(copy, available).filter((one) =>
    started.some((now) => now.id === one.id),
  );
  if (running.length === 0) return "";
  const lines = running.map(
    (one) => `- **${one.name}** (\`${one.id}\`): ${one.about}`,
  );
  return `
Stand-ins are switched on in these products for this step, in place of what needs a key or an outside account. Click the flows behind them through to the end against these answers, and say in the Result that the answers were stand-ins:

${lines.join("\n")}
`;
}

// The run's folder in the copy, by its full path: the factory's own
// (`factory/runs/`), or the project's `runs/` where the factory keeps none.
export function runsFolderOf(copy: string): string {
  const factory = join(copy, FACTORY_FOLDER, "runs");
  const project = join(copy, "runs");
  return existsSync(factory) || !existsSync(project) ? factory : project;
}

// Where a turn with a browser saves its screenshots: a full path in the
// run's folder. The browser reads a short name from the copy's top folder,
// not from the folder the agent's shell is in, so `runs/…` from a product's
// folder was looked for in the wrong place, and `../../factory/runs/…` left
// the copy and was refused (#387).
export function screenshotsSection(copy: string, card: number): string {
  const shot = join(runsFolderOf(copy), `issue-${String(card)}-<what>.png`);
  const scratch = join(copy, FACTORY_FOLDER, "scratch");
  return `## Your screenshots

Take a screenshot with your browser's tools, never with a script or a test of the product: \`browser_navigate\` to the page, then \`browser_take_screenshot\` with \`filename\` set to its full path in the run's folder (\`${shot}\`). Look at it by opening that same path with Read.
The browser reads a short name from your copy's top folder, never from the folder your shell is in, and refuses a file outside your copy (a temporary folder, the owner's project).
That holds for every file the browser reads or writes: a helper script for it (to run in the page, to upload) goes in your copy's scratch folder (\`${scratch}\`, which git ignores), never in a temporary folder.`;
}

// The prompt with where its screenshots go, when the turn has a browser.
export function withScreenshots(
  prompt: string,
  copy: string,
  card: number,
  browser: unknown,
): string {
  return browser
    ? beforeAnswer(prompt, screenshotsSection(copy, card))
    : prompt;
}

// The pictures the builder left for the card: those saved in the run's
// folder (`issue-<card>-….png`), and those its run file names that are not
// there (never saved, or not carried into the copy). The check was told
// neither, and opened a missing one three times (#415). The run file is
// looked for in the factory's folder and in the project's own `runs/`.
export function builderScreenshots(
  copy: string,
  card: number,
): { saved: string[]; missing: string[] } {
  const runs = runsFolderOf(copy);
  const own = `issue-${String(card)}-`;
  const filesOf = (folder: string) =>
    (existsSync(folder) ? readdirSync(folder) : [])
      .filter((name) => name.startsWith(own))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => join(folder, name));
  const saved = filesOf(runs).filter((path) => IMAGE.test(path));
  const named = [
    ...new Set(
      [join(copy, FACTORY_FOLDER, "runs"), join(copy, "runs")]
        .flatMap(filesOf)
        .filter((path) => path.endsWith(".md"))
        .flatMap((path) =>
          readFileSync(path, "utf8")
            .split(WORD_END)
            .filter((word) => IMAGE.test(word)),
        ),
    ),
  ];
  const places = (ref: string) => [
    resolve(copy, ref),
    resolve(copy, FACTORY_FOLDER, ref),
    resolve(runs, ref),
  ];
  const missing = named.filter(
    (ref) =>
      !/^[a-z]+:\/\//i.test(ref) &&
      !places(ref).some((path) => existsSync(path)),
  );
  return { saved, missing };
}

const IMAGE = /\.(png|jpe?g|webp)$/i;
const WORD_END = /[\s()[\]`"'<>]+/;

// What the card's activity says of them, so a later look back can tell who
// missed them: the builder who never saved them or the copy that lost them.
export function screenshotsActivity(found: {
  saved: string[];
  missing: string[];
}): string {
  const count = found.saved.length;
  const gone = found.missing.length;
  const left = count === 0 ? "no" : String(count);
  const lost =
    gone > 0 ? `; ${String(gone)} named in the run file: missing` : "";
  return `The builder left ${left} ${count === 1 ? "screenshot" : "screenshots"} in the run's folder${lost}`;
}

// The check's instructions about the builder's pictures: which are in its
// copy, and which are not, so it takes its own and does not look again.
function builderScreenshotsSection(
  found: ReturnType<typeof builderScreenshots>,
  copy: string,
): string {
  const list = (paths: string[]) => paths.map((p) => `- \`${p}\``).join("\n");
  const saved =
    found.saved.length > 0
      ? `The builder's screenshots in your copy (open them with Read, from these paths):\n\n${list(found.saved)}`
      : `The builder left no screenshots in your copy's run folder (\`${runsFolderOf(copy)}\`): take your own.`;
  const missing =
    found.missing.length > 0
      ? `\n\nThe run file names these pictures, but they are not in your copy:\n\n${list(found.missing)}\n\nThey were never saved or did not reach your copy: take your own screenshot of that screen with your browser and do not try to open it again.`
      : "";
  return `## The builder's screenshots

${saved}${missing}`;
}

// The prompt of a step in a conversation of its own (the feature check),
// with its copy's products (those the factory `started` for it, with their
// addresses); `resume`: it checked this card before.
export async function ownStepPrompt(
  tools: {
    card: BoardCard;
    available: Available;
    at: { build: () => Promise<{ path: string }> };
  },
  step: Parameters<typeof stepPrompt>[1],
  input: { report: string | null },
  conversation: { resume: boolean },
  started: Started[] = [],
): Promise<string> {
  const again = conversation.resume;
  const prompt = stepPrompt(tools.card, step, input, { own: true, again });
  const copy = (await tools.at.build()).path;
  const shots = builderScreenshotsSection(
    builderScreenshots(copy, tools.card.number),
    copy,
  );
  return beforeAnswer(
    beforeAnswer(prompt, shots),
    productsSection(copy, tools.available, started),
  );
}

// The step's turn in its own conversation, its copy's products with a
// screen running meanwhile, started and stopped by the factory
// (copy-servers.ts). When they do not start, the turn is not taken: `stopped`
// says why, with what the products wrote.
export async function ownStepTurn<A>(
  tools: Parameters<typeof ownStepPrompt>[0] & {
    onActivity: (line: string) => void;
    agent: (
      prompt: string,
      conversation: { id: string; resume: boolean },
    ) => Promise<A>;
  },
  step: Parameters<typeof stepPrompt>[1],
  input: { report: string | null },
  conversation: { id: string; resume: boolean },
): Promise<{ answer: A } | { stopped: string }> {
  const copy = (await tools.at.build()).path;
  tools.onActivity(
    screenshotsActivity(builderScreenshots(copy, tools.card.number)),
  );
  try {
    return await withCopyProducts(
      copy,
      tools.available,
      tools.onActivity,
      async (started) => ({
        answer: await tools.agent(
          await ownStepPrompt(tools, step, input, conversation, started),
          { ...conversation },
        ),
      }),
    );
  } catch (error) {
    if (error instanceof ScreensDidNotStart) return { stopped: error.message };
    throw error;
  }
}

// A turn's own browser, saving in its copy; one that did not start is
// said in the turn's activity, and the turn goes on without one.
export async function turnBrowser(
  options: { browser?: (wish?: BrowserWish) => Promise<Browser> },
  copy: string,
  onActivity: (line: string) => void,
): Promise<Browser | null> {
  if (!options.browser) return null;
  try {
    return await options.browser({ saveIn: copy });
  } catch (error) {
    onActivity(
      `No browser this turn: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
}
