// What Doodle works from: its files (skill-folder.ts: the doodle/ folder
// of the skills, and a project's own in factory/doodle/, which wins). The
// code never reads meaning from them; it only says which of Kobble's tools
// goes by which name there.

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
  `${TOOL_NAMES}\n\n${instructionsOf(doodleFiles(factory))}`;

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
