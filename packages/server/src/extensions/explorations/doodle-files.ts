// What Doodle works from: its files (skill-folder.ts: the doodle/ folder
// of the skills, and a project's own in factory/doodle/, which wins). The
// code never reads meaning from them; it only says which of Kobble's tools
// goes by which name there.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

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

// The project's products, what each already says it uses and what their kits
// suggest for what many products need later. The uses are given here because,
// left to look, Doodle named the kit's tool without reading a product. They are
// its package.json's packages and its blueprint as they are now: no list of
// them is kept. "" without products.
function kitsSuggest(factory: string): string {
  if (!factory) return "";
  const { products } = findProducts(factory);
  if (products.length === 0) return "";
  const project = dirname(factory);
  const kitOf = (kind: string) => allKits.find((kit) => kit.kind === kind);
  const used = new Set(products.map((one) => kitOf(one.kind)));
  return [
    "<!-- the project's products -->",
    "# The project's products, what they use and what their kits suggest",
    ...products.map((one) => {
      const folder = relative(project, one.folder) || ".";
      const kit = kitOf(one.kind)?.name ?? "no kit";
      return `## ${one.name} (\`${folder}\`, ${kit})\n\n${usesOf(one.folder)}`;
    }),
    ...[...used].flatMap((kit) => suggestedBy(kit)),
  ].join("\n\n");
}

// A very long blueprint is cut, so the instructions stay a size a turn takes.
const BLUEPRINT_AT_MOST = 12_000;

function usesOf(folder: string): string {
  const packages = dependenciesIn(join(folder, "package.json"));
  const depends =
    packages.length > 0
      ? `Its package.json depends on: ${packages.join(", ")}.`
      : "No package.json names a package.";
  const file = join(folder, "BLUEPRINT.md");
  if (!existsSync(file)) return `${depends}\n\nIt has no BLUEPRINT.md.`;
  const whole = readFileSync(file, "utf8").trim();
  const text =
    whole.length > BLUEPRINT_AT_MOST
      ? `${whole.slice(0, BLUEPRINT_AT_MOST)}\n\n(Cut here: read the file for the rest.)`
      : whole;
  return `${depends}\n\nIts BLUEPRINT.md:\n\n${text.replace(/^#/gm, "###")}`;
}

function dependenciesIn(file: string): string[] {
  try {
    const { dependencies } = JSON.parse(readFileSync(file, "utf8")) as {
      dependencies?: Record<string, string>;
    };
    return Object.keys(dependencies ?? {});
  } catch {
    return [];
  }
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
