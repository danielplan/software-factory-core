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
import { bugCheck, bugSection } from "./bug-check.ts";
import type { BugCheck } from "./check-result.ts";
import { withCheckControl } from "./check-control.ts";
import type { Ending } from "./endings.ts";
import { stepPrompt } from "./prompts.ts";
import {
  copyParts,
  type Started,
  withRestartableCopyProducts,
} from "./copy-servers.ts";
import { ScreensDidNotStart } from "./screens-failed.ts";
import {
  realAiSection,
  standInsSection,
  tryItSection,
} from "./copy-stand-ins.ts";
import { runFileSection, runFoldersOf, runsFolderOf } from "./run-folder.ts";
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
  // Implement is not told what only the check writes (its Proof, Try it).
  step: "check" | "implement" = "check",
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
${standInsSection(copy, available, started)}${step === "check" ? realAiSection(copy, available, started) + tryItSection(copy, available, started) : ""}
An address not listed here (the owner's app at its usual port, another card's) is not your copy's: do not check the feature there; say what you could not try and why when you finish.`;
}

// Where a turn with a browser saves its screenshots: a full path in the
// run's folder (a short name goes there too, shot-names.ts). The browser
// reads any other path from the copy's top folder,
// not from the folder the agent's shell is in, so `runs/…` from a product's
// folder was looked for in the wrong place, and `../../factory/runs/…` left
// the copy and was refused (#387).
export function screenshotsSection(copy: string, card: number): string {
  const shot = join(runsFolderOf(copy), `issue-${String(card)}-<what>.png`);
  const scratch = join(copy, FACTORY_FOLDER, "scratch");
  return `## Your screenshots

Take a screenshot with your browser's tools, never with a script or a test of the product: \`browser_navigate\` to the page, then \`browser_take_screenshot\` with \`filename\` set to its full path in the run's folder (\`${shot}\`). Look at it by opening that same path with Read.
A picture given only a short name (no folder) is saved in the run's folder too, and every screenshot's answer says its full path.
The browser reads any other short path from your copy's top folder, never from the folder your shell is in, and refuses a file outside your copy (a temporary folder, the owner's project).
That holds for every file the browser reads or writes: a helper script for it (to run in the page, to upload) goes in your copy's scratch folder (\`${scratch}\`, which git ignores), never in a temporary folder.`;
}

// A turn's browser: one it has, or none and why (said to the turn).
export type TurnBrowser = { browser: Browser } | { browser: null; why: string };

// What a turn without a browser is told. Asked for screenshots and given
// nothing to take them with, it built a screenshot tool of its own, which
// hung, and spent most of its time on it (#421).
export function noScreenshotsSection(why: string): string {
  return `## No screenshots this turn

Your browser did not start (${why}), so its tools are not there and you cannot take a screenshot this turn. That is not yours to solve: never write a script, a test or a temporary file to take one, and never look for a browser program of your own.
Describe what you saw in words instead (the steps you tried and what happened), by reading the code and running the product's tests where that shows it. Say when you finish that screenshots are missing because the browser did not start.`;
}

// What a turn that must look at a page says when it has no browser: the
// check cannot do its work, so it is not run and the card waits for the owner
// (blocked). Left to the agent, it fell back to the shell, took no
// screenshots and still ended `done` (#606). Null when the turn has a
// browser or needs none.
export function browserMissing(
  turn: TurnBrowser,
  needed: boolean,
): { status: "setup"; text: string } | null {
  if (turn.browser || !needed) return null;
  return {
    status: "setup",
    text: `The feature check could not look at the product in a page, because no browser started: ${turn.why}\n\nNothing was checked on screen, so the check is still pending.`,
  };
}

// The prompt with where its screenshots go when the turn has a browser, or
// what to do instead when it has none.
export function withScreenshots(
  prompt: string,
  copy: string,
  card: number,
  turn: TurnBrowser,
): string {
  return beforeAnswer(
    prompt,
    turn.browser
      ? screenshotsSection(copy, card)
      : noScreenshotsSection(turn.why),
  );
}

// The pictures the builder left for the card: those saved in the run's
// folder (`issue-<card>-….png`), and those its run file names that are not
// there (never saved, or not carried into the copy). The check was told
// neither, and opened a missing one three times (#415). Both are looked for
// in the factory's folder and in the project's own `runs/`.
export function builderScreenshots(
  copy: string,
  card: number,
): { saved: string[]; missing: string[] } {
  const runs = runsFolderOf(copy);
  const own = `issue-${String(card)}-`;
  const folders = runFoldersOf(copy);
  const filesOf = (folder: string) =>
    (existsSync(folder) ? readdirSync(folder) : [])
      .filter((name) => name.startsWith(own))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => join(folder, name));
  const saved = folders.flatMap(filesOf).filter((path) => IMAGE.test(path));
  const named = [
    ...new Set(
      folders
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

// What the builder said it did not prove: each is one more thing the check
// must answer, and its finish is refused while one has no verdict.
export function doubtsSection(doubts: string[]): string {
  if (doubts.length === 0) return "";
  const list = doubts
    .map((line, at) => `${String(at + 1)}. ${line}`)
    .join("\n");
  return `## The builder's doubts

The builder wrote that it did not prove these. They are part of what must be proven: give every one a verdict in \`promises\`, naming its number in \`doubts\` (\`doubts: [1]\`; one promise may answer several). Your finish is refused while one has none.

${list}

Try each, and prove it or report it as \`not-proven\` (with \`why\`, \`look_at\` and \`try_it\`, as proof.md says).`;
}

// The prompt of a step in a conversation of its own (the feature check),
// with its copy's products (those the factory `started` for it, with their
// addresses); `resume`: it checked this card before.
export async function ownStepPrompt(
  tools: {
    card: BoardCard;
    available: Available;
    at: { build: () => Promise<{ path: string }> };
    // What the builder said it did not prove (its "Not proven" list): the
    // feature check settles each one.
    doubts?: () => string[];
  },
  step: Parameters<typeof stepPrompt>[1],
  input: { report: string | null },
  conversation: { resume: boolean; ending: Ending },
  started: Started[] = [],
): Promise<string> {
  const { resume: again, ending } = conversation;
  const own = { own: true, again, ending };
  const prompt = stepPrompt(tools.card, step, input, own);
  const copy = (await tools.at.build()).path;
  const shots = builderScreenshotsSection(
    builderScreenshots(copy, tools.card.number),
    copy,
  );
  const run = runFileSection(copy, tools.card.number);
  const products = beforeAnswer(
    beforeAnswer(beforeAnswer(prompt, run), shots),
    productsSection(copy, tools.available, started),
  );
  if (step.skill !== "check-feature") return products;
  const doubted = beforeAnswer(products, doubtsSection(tools.doubts?.() ?? []));
  return beforeAnswer(doubted, bugSection(tools.card));
}

// What a turn needs besides its prompt: a browser, what its session is told
// (env), and the builder's doubts its finish must answer.
export type StepNeeds = {
  browser: boolean;
  env?: Record<string, string>;
  doubts?: string[];
  bug?: BugCheck;
};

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
      clashes: undefined,
      needs: StepNeeds,
      ending: Ending,
    ) => Promise<A>;
  },
  step: Parameters<typeof stepPrompt>[1],
  input: { report: string | null },
  conversation: { id: string; resume: boolean },
  ending: Ending,
): Promise<{ answer: A } | { stopped: string }> {
  const copy = (await tools.at.build()).path;
  tools.onActivity(
    screenshotsActivity(builderScreenshots(copy, tools.card.number)),
  );
  try {
    return await withRestartableCopyProducts(
      copy,
      tools.available,
      tools.onActivity,
      async (open) =>
        await withCheckControl(open, async (control) => {
          const prompt = await ownStepPrompt(
            tools,
            step,
            input,
            { ...conversation, ending },
            open.started,
          );
          return {
            answer: await tools.agent(
              control ? beforeAnswer(prompt, control.guide) : prompt,
              { ...conversation },
              undefined,
              {
                browser: open.started.some((one) => one.screen),
                ...(control ? { env: control.env } : {}),
                ...(step.skill === "check-feature" && tools.doubts
                  ? { doubts: tools.doubts() }
                  : {}),
                ...(step.skill === "check-feature"
                  ? bugCheck(tools.card, conversation.resume)
                  : {}),
              },
              ending,
            ),
          };
        }),
    );
  } catch (error) {
    if (error instanceof ScreensDidNotStart) return { stopped: error.message };
    throw error;
  }
}

const BROWSER_TRIES = 2;
const BETWEEN_TRIES_MS = 2000;

// A turn's own browser, saving in its copy. One that does not start is
// tried once more; when it still does not, the turn's activity says why and
// the turn goes on without one, told so (withScreenshots).
export async function turnBrowser(
  options: {
    browser?: (wish?: BrowserWish) => Promise<Browser>;
    wait?: (ms: number) => Promise<void>;
  },
  copy: string,
  onActivity: (line: string) => void,
): Promise<TurnBrowser> {
  const open = options.browser;
  if (!open) return { browser: null, why: "this factory has no browser" };
  const wait =
    options.wait ??
    ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  let why = "";
  for (let attempt = 1; attempt <= BROWSER_TRIES; attempt++) {
    try {
      const namesIn = runsFolderOf(copy);
      const wish = { saveIn: copy, localFiles: true, namesIn };
      return { browser: await open(wish) };
    } catch (error) {
      why = error instanceof Error ? error.message : String(error);
      if (attempt < BROWSER_TRIES) await wait(BETWEEN_TRIES_MS);
    }
  }
  onActivity(`No browser this turn, after a second try: ${why}`);
  return { browser: null, why };
}
