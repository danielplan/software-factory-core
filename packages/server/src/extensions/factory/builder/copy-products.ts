// What a step that tries the product is told about its copy's products:
// each one's start command, its folder and the address it answers at, as
// the factory starts them. Without it the feature check went looking
// through the factory's settings and the computer's programs and ports,
// and was refused (#381).

import { join, relative, resolve } from "node:path";

import { beforeAnswer } from "../../../extension-guides.ts";
import type { Browser, BrowserWish } from "../../../kobble/browser.ts";
import { copyParts, type Started } from "./copy-servers.ts";
import {
  aiSection,
  situationsLine,
  standInsSection,
  tryItSection,
} from "./copy-stand-ins.ts";
import { trialSection } from "./copy-trying.ts";
import { runsFolderOf } from "./run-folder.ts";
import {
  addressOf,
  type Available,
  FACTORY_FOLDER,
  type Part,
} from "@software-factory/core";

// The products the factory starts, said for the copy, on the copy's own
// ports (copy-servers.ts); those it `started` for the step with where they
// answer. "" when it has none or its factory
// cannot be read.
export function productsSection(
  copy: string,
  available: Available,
  started: Started[] = [],
  // Try it may also say which situation the card's "Try it" makes.
  trying = false,
  // The step may ask the factory to start what is switched off.
  onRequest = false,
): string {
  const root = join(copy, FACTORY_FOLDER);
  const parts = copyParts(copy, available);
  const lines = parts
    .filter((part) => part.area === "products" && part.run)
    .map((part) => {
      const name = `**${part.name}** (\`${part.id}\`)`;
      const now = started.find((one) => one.id === part.id);
      if (now) {
        const at = now.address ? ` at ${now.address}` : "";
        return `- ${name}: running${at}, started by the factory from your copy`;
      }
      if (onRequest) return `- ${name}: ${offAs(part)}`;
      const folder = relative(copy, resolve(root, part.folder ?? ".")) || ".";
      const command = `\`${(part.run ?? []).join(" ")}\` in \`${folder}\``;
      const address = addressOf(part, parts, root);
      const at = address ? `, at ${address}` : "";
      const first = part.dependsOn.map((id) => "`" + id + "`").join(", ");
      const needs = first ? `; start ${first} first` : "";
      return `- ${name}: ${command}${at}${needs}`;
    });
  if (lines.length === 0) return "";
  const ask = onRequest
    ? " For a product that is switched off and that you need, ask the factory to start it (below)."
    : "";
  const intro =
    started.length > 0
      ? `The factory started your copy's products with a screen for this step, on your copy's own ports, and stops them when your step ends: open them in your browser at the addresses below. Never start them yourself: nothing you start keeps running after its command ends.${ask}`
      : `Nothing of your copy runs when your step starts. A command you run ends with your command: nothing keeps running in the background.${ask}`;
  return `## Your copy's products

${intro} These are the addresses: never read the factory's settings or list the computer's programs and ports to find them.

${lines.join("\n")}
${startedSections(copy, available, started, trying)}${situationsLine(copy, available)}
An address not listed here (the owner's app at its usual port, another card's) is not your copy's: do not check the feature there; say on the page what you could not try and why.`;
}

const offAs = (part: Part) =>
  part.start === "never"
    ? "switched off; the factory never starts it"
    : "switched off";

// What is true of the products the factory started: their stand-ins, what is
// set up for trying, how to try the AI, and for Try it the situations.
export function startedSections(
  copy: string,
  available: Available,
  started: Started[],
  trying: boolean,
): string {
  return [
    standInsSection(copy, available, started),
    trialSection(copy, available, started, trying),
    aiSection(copy, available, started),
    trying ? tryItSection(copy, available, started) : "",
  ].join("");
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

Take a screenshot with your browser's tools, never with a script or a test of the product: call \`browser_take_screenshot\` with \`filename\` set to its full path in the run's folder (\`${shot}\`).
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
Say on the card's page, in words, what you saw, and that screenshots are missing because the browser did not start.`;
}

// What a turn that must look at a page says when it has no browser: it
// cannot do its work, so it is not run and is tried again later. Left to the
// agent, it fell back to the shell, took no screenshots and still ended
// `done` (#606). Null when the turn has a browser or needs none.
export function browserMissing(
  turn: TurnBrowser,
  needed: boolean,
): { status: "setup"; text: string } | null {
  if (turn.browser || !needed) return null;
  return {
    status: "setup",
    text: `Mimic could not look at the product in a page, because no browser started: ${turn.why}\n\nNothing was tried on screen.`,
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
