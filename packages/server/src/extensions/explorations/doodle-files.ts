// What Doodle works from: its files (skill-folder.ts: the doodle/ folder
// of the skills, and a project's own in factory/doodle/, which wins). The
// code never reads meaning from them; it only says which of Kobble's tools
// goes by which name there.

import { existsSync, readFileSync } from "node:fs";
import { dirname, relative } from "node:path";

import { findProducts, type Kit } from "@software-factory/core";
import { allKits, laterToolsIn } from "@software-factory/kits";

import {
  type GuideFile,
  guideFiles,
  instructionsOf,
} from "../../skill-folder.ts";

export const doodleFiles = (factory: string): GuideFile[] =>
  guideFiles(factory, "doodle");

const TOOL_NAMES = [
  "Your files follow, each under its name. In them, **card**, **arrange**, **look**, **ask** and **park** are the tools of those names;",
  "**call the Expert** is call_expert; **run the app** is run_app; **write the plan** is write_plan; **send or drop** is send and drop;",
  "**search** is Read, Grep, Glob, WebSearch and WebFetch. A card's look is the product's: its theme's colours and font are in every card's frame.",
  'Every frame also has the ready styles of the example cards: ways or screens beside each other go in class="side" (the card widens for them), a phone screen in class="phone".',
].join("\n");

export const doodleInstructionFiles = (factory: string): string =>
  [TOOL_NAMES, instructionsOf(doodleFiles(factory)), kitsSuggest(factory)]
    .filter(Boolean)
    .join("\n\n");

// The project's products and, for those whose kit suggests tools for what many
// products need later, the kit's own words. What a product already uses is in
// its blueprint and its package.json: no list of it is kept. "" when no kit of
// the project suggests any.
function kitsSuggest(factory: string): string {
  if (!factory) return "";
  const { products } = findProducts(factory);
  const project = dirname(factory);
  const kitOf = (kind: string) => allKits.find((kit) => kit.kind === kind);
  const lines = products.map((one) => {
    const folder = relative(project, one.folder) || ".";
    return `- **${one.name}**: \`${folder}\`, ${kitOf(one.kind)?.name ?? "no kit"}.`;
  });
  const used = new Set(products.map((one) => kitOf(one.kind)));
  const suggested = [...used].flatMap((kit) => suggestedBy(kit));
  if (suggested.length === 0) return "";
  return [
    "<!-- the project's kits -->",
    "# The project's products and what their kits suggest",
    lines.join("\n"),
    ...suggested,
  ].join("\n\n");
}

function suggestedBy(kit: Kit | undefined): string[] {
  const [page] = kit?.rules ?? [];
  if (!kit || !page || !existsSync(page)) return [];
  const tools = laterToolsIn(readFileSync(page, "utf8"));
  return tools
    ? [`## ${kit.name}: what many products need later\n\n${tools}`]
    : [];
}

// The team's own pages as they are now, for every turn: the instructions stay
// as they were when a talk started, so a line written since goes here.
export function ownPagesNow(factory: string): string[] {
  const own = doodleFiles(factory).filter(
    (one) => one.own && one.name.endsWith(".md"),
  );
  if (own.length === 0) return [];
  return [
    "",
    "(The team's own files, as they are now. They win over what you read before:",
    `${instructionsOf(own)})`,
  ];
}
