// What Doodle works from: its files (kobble/agent-files.ts: the doodle/ folder
// of the skills, and a project's own in factory/doodle/, which wins). The
// code never reads meaning from them; it only says which of Kobble's tools
// goes by which name there.

import { join } from "node:path";

import { doodleFolder } from "@software-factory/skills";

import {
  type AgentFile,
  agentFiles,
  instructionsOf,
} from "../../kobble/agent-files.ts";

export const doodleFiles = (factory: string): AgentFile[] =>
  agentFiles(doodleFolder, join(factory, "doodle"));

const TOOL_NAMES = [
  "Your files follow, each under its name. In them, **card** and **arrange** are the tools of those names;",
  "**look** is look_at_board; **ask** is ask; **call the Expert** is call_expert; **park** is add_exploration;",
  "**run the app** is prototype (remove takes a prototype off, on their word); **write the plan** is plan; **send or drop** is hand_off and drop;",
  "**search** is Read, Grep, Glob, WebSearch and WebFetch. A card's look is the product's: its theme's colours and font are in every card's frame.",
  'Every frame also has the ready styles of the example cards: ways or screens beside each other go in class="side" (the card widens for them), a phone screen in class="phone".',
].join("\n");

export const doodleInstructionFiles = (factory: string): string =>
  `${TOOL_NAMES}\n\n${instructionsOf(doodleFiles(factory))}`;
