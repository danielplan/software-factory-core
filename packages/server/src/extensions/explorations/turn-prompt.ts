// What Doodle is told with the team's words at each turn: what people did
// on the board since it last spoke, what the Expert did in the chat, the
// prototypes it builds now and those that do not start (with what their
// start printed), the board, the plan card, the concepts explained and the
// question still open.

import { mkdirSync } from "node:fs";
import { join } from "node:path";

import {
  type Ask,
  type KobbleStore,
  makerEffort,
  makerModel,
  shellHolds,
} from "@software-factory/core";

import type { TurnRights } from "../../coach/talk.ts";
import { writingMemory } from "../../memory/agents.ts";
import { closedEnv, TRIAL_KEYS } from "../../outside/closed-copy.ts";
import { homeOf } from "../../prototypes/copies.ts";

import { explorationOf } from "./actions.ts";
import { stillOpen } from "./ask-words.ts";
import { boardText } from "./board-things.ts";
import { doodleInstructionFiles } from "./doodle-files.ts";
import { planReading } from "./card.ts";
import { IN_WINDOW, ON_CANVAS } from "./in-window.ts";
import { makingNow, notStartingNow } from "./making-words.ts";
import { doodleSeesProduct } from "./product-picture.ts";

export function turnPrompt(
  store: KobbleStore,
  id: string,
  said: string,
  since: { did: string[]; expert: string[]; open?: Ask },
  // The prototypes Doodle builds now, those that do not start, whether the
  // product has situations (situationsNote), and the language the message
  // was spoken in, when it was said out loud.
  now: {
    making: string[];
    notStarting: string[];
    situations: string;
    ourWay: string[];
    spokenIn?: string;
  },
): string {
  const { making, notStarting, situations, ourWay, spokenIn } = now;
  const exploration = explorationOf(store, id);
  const heard = exploration.heard.map((one) => `- ${one.text}`);
  const { did, expert, open } = since;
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
    `(${planReading(store, id)})`,
    ...(open ? [stillOpen(open)] : []),
    ...ourWay,
    "",
    KEEP_UP,
    ...(spokenIn ? ["", VOICE_RULES] : []),
  ].join("\n");
}

// What an agent cannot know by itself, and Codex leaves undone without it.
// Nothing about how to answer: that is the talk's own.
const KEEP_UP =
  "(As you go, keep the plan and the board in step with what you now know. A question with answers to pick goes in ask, not in your words.)";

function sinceLines(words: string[], who: string): string[] {
  return words.length > 0
    ? ["", `(Since you last spoke, ${who}${words.join("; ")}.)`]
    : [];
}

// What Doodle's turn may do. In its own copy it works like any coding agent:
// every command runs without being judged, and it reads the project and the
// web. What must not happen is held by the computer (core's own-shell.ts, the
// same for Claude Code and Codex), also inside a script: the project is read,
// never written, its branches too; the secrets are hidden; a push has nobody
// to sign in as; and an app it starts there reaches the outside only as a
// prototype may (outside/closed-copy.ts). The commands that push, use `gh` or
// name a `.env` file stay refused by their words as well. Those refusals are
// the protection working and are not filed; any other refusal is Kobble's
// bug, never the team's to fix (refusals.ts).
// Where the computer cannot hold those limits (macOS, Windows, Linux without
// bubblewrap), Doodle works as before: the commands a build needs, none that
// names the product's main folder.
// The same with the shared memory to write, which Doodle keeps as it talks.
export const doodleRights = (on: Parameters<typeof rightsFor>[0]): TurnRights =>
  writingMemory(on.project, rightsFor(on), true);

export function rightsFor(
  on: { root: string; project: string; exploration: string },
  holds: boolean = shellHolds(),
): TurnRights {
  const copies = copiesFolder(on.project, on.exploration);
  mkdirSync(copies, { recursive: true });
  const secrets = [
    "Read(**/.env*)",
    "Edit(**/.env*)",
    "Write(**/.env*)",
    ...envFileCommands(),
  ];
  return {
    agent: "explorer",
    readOnly: true,
    tools: [...READING, "Edit", "Write", "Bash"],
    editFolder: copies,
    model: makerModel(on.root),
    effort: makerEffort(on.root),
    timeLimitMs: BUILD_WITHIN_MS,
    ...(holds
      ? { shell: ownShell(on, copies), deny: secrets }
      : {
          // A shell of its own refuses nothing, so only here is Doodle told
          // what is refused.
          ownFolder: copies,
          allow: [
            ...BUILD_COMMANDS.map((command) => `Bash(${command} *)`),
            "Bash(./*)",
          ],
          deny: [
            ...secrets,
            `Bash(*${on.project}/*)`,
            `Bash(*${on.project} *)`,
            `Bash(*${on.project})`,
          ],
        }),
  };
}

function ownShell(
  on: { project: string; exploration: string },
  copies: string,
): NonNullable<TurnRights["shell"]> {
  // The test accounts' keys a trial copy's server was given are not passed on.
  const trying = (process.env[TRIAL_KEYS] ?? "").split(",").filter(Boolean);
  return {
    project: on.project,
    copies,
    allCopies: homeOf(on.project),
    branches: `factory/${on.exploration}`,
    env: {
      ...Object.fromEntries(trying.map((name) => [name, ""])),
      ...closedEnv(copies, process.env),
      FACTORY_OWN_SHELL: "1",
    },
  };
}

// Where the computer cannot hold a shell's limits, what a prototype's build
// runs: its packages and tools, git, scripts.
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
    doodleInstructionFiles(on.root ?? ""),
    doodleSeesProduct(on.root ?? "", on.project),
    inWindow ? IN_WINDOW : ON_CANVAS,
  ].join("\n\n");
}
