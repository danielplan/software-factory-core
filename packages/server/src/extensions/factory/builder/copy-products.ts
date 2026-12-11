// What a step that tries the product is told about its copy's products:
// each one's start command, its folder and the address it answers at, as
// the factory starts them. Without it the feature check went looking
// through the factory's settings and the computer's programs and ports,
// and was refused (#381).

import { existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { beforeAnswer } from "../../../extension-guides.ts";
import type { BoardCard } from "./decide.ts";
import { stepPrompt } from "./prompts.ts";
import {
  addressOf,
  type Available,
  FACTORY_FOLDER,
  loadFactory,
} from "@software-factory/core";

// The products the factory starts, said for the copy; "" when it has none
// or its factory cannot be read.
export function productsSection(copy: string, available: Available): string {
  const root = join(copy, FACTORY_FOLDER);
  const loaded = loadFactory(root, available);
  if ("problem" in loaded) return "";
  const lines = loaded.parts
    .filter((part) => part.area === "products" && part.run)
    .map((part) => {
      const folder = relative(copy, resolve(root, part.folder ?? ".")) || ".";
      const address = addressOf(part, loaded.parts, root);
      const command = (part.run ?? []).join(" ");
      const at = address ? `, at ${address}` : "";
      const first = part.dependsOn.map((id) => "`" + id + "`").join(", ");
      const needs = first ? `; start ${first} first` : "";
      return `- **${part.name}** (\`${part.id}\`): \`${command}\` in \`${folder}\`${at}${needs}`;
    });
  if (lines.length === 0) return "";
  return `## Your copy's products

Nothing of your copy runs when your step starts. Start what you need yourself, with its command in its folder, and stop it when you are done. These are the addresses: never read the factory's settings or list the computer's programs and ports to find them.

${lines.join("\n")}

When an address already answers before you started its product, that server is not your copy's (the owner's or another card's): do not check the feature there; say in the Result what you could not try and why.`;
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
  return `## Your screenshots

Save each screenshot with the browser in the run's folder, by its full path (\`${shot}\`), and open it from that same path.
The browser reads a short name from your copy's top folder, never from the folder your shell is in, and refuses a file outside your copy (a temporary folder, the owner's project).`;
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

// The prompt of a step in a conversation of its own (the feature check),
// with its copy's products; `resume`: it checked this card before.
export async function ownStepPrompt(
  tools: {
    card: BoardCard;
    available: Available;
    at: { build: () => Promise<{ path: string }> };
  },
  step: Parameters<typeof stepPrompt>[1],
  input: { report: string | null },
  conversation: { resume: boolean },
): Promise<string> {
  const again = conversation.resume;
  const prompt = stepPrompt(tools.card, step, input, { own: true, again });
  const copy = (await tools.at.build()).path;
  return beforeAnswer(prompt, productsSection(copy, tools.available));
}
