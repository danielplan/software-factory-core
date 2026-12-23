// What Doodle is told with the team's words at each turn: what people did
// on the board since it last spoke, what the Expert did in the chat, the
// prototypes it builds now and those that do not start (with what their
// start printed), the board, the plan card and the concepts explained, and
// how to answer.

import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type KobbleStore,
  makerEffort,
  makerModel,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import type { TurnRights } from "../../coach/talk.ts";
import { homeOf } from "../../prototypes/copies.ts";

import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import { IN_WINDOW, ON_CANVAS } from "./in-window.ts";
import { makingNow, notStartingNow } from "./making-words.ts";
import { doodleSeesProduct } from "./product-picture.ts";

export function turnPrompt(
  store: KobbleStore,
  id: string,
  said: string,
  since: { did: string[]; expert: string[] },
  // The prototypes Doodle builds now, those that do not start, whether the
  // product has situations (situationsNote), and the language the message
  // was spoken in, when it was said out loud.
  now: {
    making: string[];
    notStarting: string[];
    situations: string;
    spokenIn?: string;
  },
): string {
  const { making, notStarting, situations, spokenIn } = now;
  const exploration = explorationOf(store, id);
  const heard = exploration.heard.map((one) => `- ${one.text}`);
  const { did, expert } = since;
  return [
    said,
    ...sinceLines(did, "they "),
    ...sinceLines(expert, ""),
    ...makingNow(making),
    ...notStartingNow(notStarting),
    "",
    situations,
    "",
    "(The board now:",
    boardText(exploration, store.board(id)),
    ...(heard.length > 0 ? ["What we heard:", ...heard] : []),
    ")",
    `(${cardText(store.card(id))})`,
    "",
    "(Think it through as your guide says, update the board and the plan, then answer in a line or two, always in words and after the work; a question goes in the question box, last.)",
    ...(spokenIn ? ["", VOICE_RULES] : []),
  ].join("\n");
}

function sinceLines(words: string[], who: string): string[] {
  return words.length > 0
    ? ["", `(Since you last spoke, ${who}${words.join("; ")}.)`]
    : [];
}

// What Doodle's turn may do. It reads the product, and the web for what the
// product cannot tell it (prices, services, rules, how others solve it); it
// builds the prototype itself, in the prototype's copy: Edit and Write only
// inside the idea's copies folder (the main checkout is read-only, a rule of
// Claude Code's `--add-dir`), and Bash for the commands a build needs there,
// allowed so that none is judged or refused (the build tools, git, scripts,
// and `sed`). Claude Code cannot limit Bash to a folder, so a command that
// names the product's main checkout or a `.env` file is refused (and
// `git push`, for everyone), and the guide says to run every command in the
// copy, and to look at the product with its reading tools. Those refusals are
// the protection working and are not filed; any other refusal is Kobble's
// bug, never the team's to fix (refusals.ts).
export function rightsFor(on: {
  root: string;
  project: string;
  exploration: string;
}): TurnRights {
  const copies = copiesFolder(on.project, on.exploration);
  mkdirSync(copies, { recursive: true });
  return {
    agent: "explorer",
    readOnly: true,
    tools: [...READING, "Edit", "Write", "Bash"],
    editFolder: copies,
    model: makerModel(on.root),
    effort: makerEffort(on.root),
    timeLimitMs: BUILD_WITHIN_MS,
    allow: [
      ...BUILD_COMMANDS.map((command) => `Bash(${command} *)`),
      "Bash(./*)",
    ],
    deny: [
      "Read(**/.env*)",
      "Edit(**/.env*)",
      "Write(**/.env*)",
      ...envFileCommands(),
      `Bash(*${on.project}/*)`,
      `Bash(*${on.project} *)`,
      `Bash(*${on.project})`,
    ],
  };
}

// What a prototype's build runs: its packages and tools, git, scripts.
const BUILD_COMMANDS = [
  "cd",
  "npm",
  "npx",
  "pnpm",
  "yarn",
  "git",
  "node",
  "sed",
  "sh",
  "bash",
  "mkdir",
  "cp",
  "mv",
];

// A command that names a `.env` file: after a space, a slash, a quote or
// `=`, or first. Never `process.env` or `import.meta.env` in a command,
// which a build needs.
function envFileCommands(): string[] {
  return ["", "*/", "* ", '*"', "*'", "*="].map(
    (before) => `Bash(${before}.env*)`,
  );
}

const READING = ["Read", "Grep", "Glob", "WebSearch", "WebFetch"];

// A turn that builds takes minutes; an hour is the most it may take.
const BUILD_WITHIN_MS = 60 * 60_000;

// Where an exploration's prototype copies live (one folder a prototype).
export function copiesFolder(project: string, exploration: string): string {
  return join(homeOf(project), exploration);
}

// What Doodle is told when the team's words were spoken: its answer is read
// out loud as it writes. Only then, never in the standing guide.
export const VOICE_RULES = [
  "(The team talked: their words end with “(Said out loud …)”, and your answer is read out loud as you write it, from its first sentence.",
  "- Answer in the language of their last words, in one or two short sentences (about 30 words at most): what you understood or decided, and one question. The board shows the rest: do not describe what you draw.",
  "- Speak first, then draw, then ask: your first sentence comes before any tool, your one question after the last tool, never the question twice. Before you read code, say one short sentence (“One moment, I'll check how orders are kept.”).",
  "- Write for the ear: no lists, tables, headings, file names or links; say choices one after the other, with your recommendation. Speak of the board as a sheet on the table between you.",
  "- A speech model wrote their words down: expect missing punctuation and the odd misheard word, read for the meaning, ask when something important is unclear.",
  "- They can stop your voice by saying “stop”; anything else they say while you speak is not heard, so keep answers short.",
  "When they attach things from the board, their words end with “(They attached, from the board: …)”: those are the things they mean.)",
].join("\n");

// What Doodle is told besides the team's words, in every turn: its guides, the
// product it sees, and where it works (the canvas, or Sprocket's window).
export function doodleInstructions(
  on: { root?: string; project: string },
  inWindow: boolean,
): string {
  return [
    doodleGuides(),
    doodleSeesProduct(on.root ?? "", on.project),
    inWindow ? IN_WINDOW : ON_CANVAS,
  ].join("\n\n");
}

// Doodle's guide, read at every turn: how it works (exploration-coach.md),
// the Expert and the hand-off (exploration-handoff.md), how it walks a
// feature's journeys and checks the plan before a hand-off
// (exploration-journeys.md), how it takes a technical idea of the team's
// (exploration-technical-ideas.md), how it builds the prototype
// (exploration-prototype.md), how it lists and opens the feature's states
// (exploration-states.md), how it keeps the made-up world
// (exploration-world.md) and how a correction of the team's becomes a design
// rule (exploration-design-rules.md).
export function doodleGuides(): string {
  return [
    "exploration-coach.md",
    "exploration-handoff.md",
    "exploration-journeys.md",
    "exploration-technical-ways.md",
    "exploration-technical-ideas.md",
    "exploration-prototype.md",
    "exploration-states.md",
    "exploration-world.md",
    "exploration-design-rules.md",
  ]
    .map((name) => readFileSync(join(guidesFolder, name), "utf8"))
    .join("\n\n");
}
