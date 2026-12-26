// The card commands (software-factory card …, command.ts): each with its
// lines in the help, the options it knows, and what it does on the board.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { ParseArgsOptionsConfig } from "node:util";

import type { Claude } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { mocksSection } from "../prototypes/mocks/for-build.ts";
import { Refused } from "../refused.ts";
import {
  type Card,
  type Cards,
  type Related,
  stageNamed,
  stageWord,
} from "./cards.ts";
import { orderCard } from "./order.ts";
import { pressMerge } from "./merge.ts";
import { cardPictures, pictureFolder, picturesSection } from "./pictures.ts";
import { ownerCheck, readyOrHold } from "./readiness.ts";

type Out = (line: string) => void;

export type Options = {
  "plan-file"?: string;
  "body-file"?: string;
  body?: string;
  prototype?: string;
  "found-while"?: string;
  on?: string;
  by?: string;
  first?: boolean;
  after?: string;
  anyway?: boolean;
};
export type Context = {
  cards: Cards;
  project: string;
  // Who is signed in to the factory's code host here; null when nobody is
  // (or the host has no sign-in).
  signedIn: () => Promise<string | null>;
  // Reads a plan for what is still the owner's to decide (readiness.ts);
  // none: a plan agreed goes straight to ready.
  claude: Claude | null;
  out: Out;
};

// A card command: its lines in the help, the options it knows (each its
// own: another command's option is refused) and what it does.
export type Verb = {
  usage: string;
  options: ParseArgsOptionsConfig;
  run: (rest: string[], options: Options, context: Context) => Promise<void>;
};

const BODY = {
  "body-file": { type: "string" },
  body: { type: "string" },
} as const;

// The options whose value is a card's number.
export const CARD_NUMBERS = ["on", "by", "found-while", "after"] as const;

// Each card command, in the order the help lists them.
export const VERBS: Record<string, Verb | undefined> = {
  list: {
    usage: `software-factory card list [stage]           the board's cards, with their stage`,
    options: {},
    run: async (rest, _options, { cards, out }) => {
      const stage = rest[0] ? stageOrRefuse(rest[0]) : null;
      const listed = (await cards.list()).filter(
        (card) => !stage || card.stage === stage,
      );
      out(listed.length > 0 ? listed.map(line).join("\n") : "No cards.");
    },
  },
  show: {
    usage: `software-factory card show <number>          a card: its text, comments, agreed plan
                                             (also one closed or off the board)`,
    options: {},
    run: async (rest, _options, { cards, project, out }) => {
      const card = await cards.show(numberOf(rest[0]));
      const into = pictureFolder(project, card.number);
      const pictures = await cardPictures(cards, project, card, into);
      out(
        [
          line(card),
          card.agreed ? "Has an agreed plan." : "No agreed plan yet.",
          ...relations("Depends on", card.dependsOn),
          ...relations("Needed by", card.neededBy),
          "",
          card.body.trim() || "(no text)",
          ...card.comments.map((c) => `\n— ${c.author}:\n${c.body.trim()}`),
          ...(pictures.length > 0 ? ["", picturesSection(pictures)] : []),
        ].join("\n"),
      );
    },
  },
  new: {
    usage: `software-factory card new <title> [--body-file <file>] [--found-while <number>]
                                             a new card in the backlog (something noticed
                                             while working on another card links back to it)`,
    options: { ...BODY, "found-while": { type: "string" } },
    run: async (rest, options, { cards, out }) => {
      const title = rest.join(" ").trim();
      if (!title) throw new Refused("Give the card a title.");
      const found = options["found-while"];
      const from = found === undefined ? null : numberOf(found);
      const made = await cards.create(
        title,
        withFoundWhile(textOf(options), from),
      );
      if (from !== null)
        await cards.comment(
          from,
          `Noticed while working on this: #${String(made.number)}.`,
        );
      out(line(made));
    },
  },
  move: {
    usage: `software-factory card move <number> <stage>  backlog, ready, doing, review, done`,
    options: {},
    run: async (rest, _options, { cards, out }) => {
      const number = numberOf(rest[0]);
      const stage = stageOrRefuse(rest[1] ?? "");
      await cards.move(number, stage);
      out(`Moved #${String(number)} to ${stageWord(stage)}.`);
    },
  },
  order: {
    usage: `software-factory card order <number> --first | --after <number>
                                             where a card stands in ready: the builder
                                             builds from the top`,
    options: { first: { type: "boolean" }, after: { type: "string" } },
    run: async (rest, options, { cards, out }) => {
      const number = numberOf(rest[0]);
      if (Boolean(options.first) === (options.after !== undefined))
        throw new Refused("Say where it goes: --first, or --after <number>.");
      const after = options.first ? null : numberOf(options.after);
      await orderCard(cards, number, after);
      const where = after === null ? "first" : `after #${String(after)}`;
      out(`#${String(number)} is now ${where} in ${stageWord("todo")}.`);
    },
  },
  comment: {
    usage: `software-factory card comment <number> --body <text> | --body-file <file>`,
    options: BODY,
    run: async (rest, options, { cards, out }) => {
      const number = numberOf(rest[0]);
      await cards.comment(number, textOf(options));
      out(`Commented on #${String(number)}.`);
    },
  },
  depends: {
    usage: `software-factory card depends <number> --on <number>
                                             the card is built only after the other one`,
    options: { on: { type: "string" } },
    run: async (rest, options, { cards, out }) => {
      const number = numberOf(rest[0]);
      const on = numberOf(options.on);
      await cards.dependOn(number, on);
      out(
        `#${String(number)} now depends on #${String(on)}: it is built after it.`,
      );
    },
  },
  replace: {
    usage: `software-factory card replace <number> --by <number>
                                             the card is not needed: the other one does it
                                             (closed with a note on both, still findable)`,
    options: { by: { type: "string" } },
    run: async (rest, options, { cards, out }) => {
      const number = numberOf(rest[0]);
      const by = numberOf(options.by);
      await cards.replace(number, by);
      out(
        `#${String(number)} is closed: #${String(by)} does it now. Both say so.`,
      );
    },
  },
  merge: {
    usage: `software-factory card merge <number> [--anyway]
                                             the owner's Merge: the running factory brings
                                             main in, settles a clash, runs all tests and
                                             merges (--anyway: a card that needs you or is broken)`,
    options: { anyway: { type: "boolean" } },
    run: async (rest, options, { project, out }) => {
      await pressMerge(
        numberOf(rest[0]),
        options.anyway === true,
        project,
        out,
      );
    },
  },
  agree: {
    usage: `software-factory card agree <number> --plan-file <file> [--prototype <branch>]
                                             the plan the owner agreed to, into the card,
                                             which moves to ready for the factory's builder,
                                             unless the plan still leaves a decision to
                                             the owner: then the question goes on the card,
                                             which waits in the backlog for the answer`,
    options: {
      "plan-file": { type: "string" },
      prototype: { type: "string" },
    },
    run: (rest, options, context) => agree(numberOf(rest[0]), options, context),
  },
};

export const CARD_USAGE = Object.values(VERBS)
  .map((verb) => verb?.usage)
  .join("\n");

// The owner agreed: the plan (with its prototype's branch, pushed, and who
// agreed when) goes into the card, which moves to ready, unless the plan
// still leaves a decision to the owner (readiness.ts).
async function agree(
  number: number,
  options: Options,
  { cards, project, signedIn, claude, out }: Context,
): Promise<void> {
  const file = options["plan-file"];
  if (!file) throw new Refused("Give the agreed plan: --plan-file <file>.");
  const plan = readFileSync(file, "utf8").trim();
  if (!plan) throw new Refused("The plan file is empty.");
  const branch = options.prototype?.trim();
  if (branch && !pushed(project, branch))
    throw new Refused(
      `The prototype's branch ${branch} is not on the repository yet: push it (git push -u origin ${branch}), then agree again.`,
    );
  const who = await signedIn();
  const date = new Date().toISOString().slice(0, 10);
  await cards.writePlan(
    number,
    [
      plan,
      "",
      branch
        ? `**Prototype:** branch \`${branch}\`, to build on.${await mocksSection(project, branch)}`
        : "**Prototype:** none.",
      `**Agreed by:** ${who ?? "the owner"}, ${date}.`,
    ].join("\n"),
  );
  const question = await readyOrHold(
    cards,
    number,
    plan,
    claude ? ownerCheck(claude, project) : undefined,
  );
  out(
    question
      ? `#${String(number)} has its agreed plan but is not ready: it leaves a decision to the owner. The question is on the card, which waits in the backlog for the answer:\n${question}`
      : `#${String(number)} has its agreed plan and is ready: the factory's builder takes it from there.`,
  );
}

// A card as one line: its number, its stage, its title, what it waits for.
function line(card: Card): string {
  const column = card.stage ? stageWord(card.stage) : card.column;
  const waits =
    card.waitsFor.length > 0
      ? `  (waits for ${card.waitsFor.map(ref).join(", ")})`
      : "";
  return `${ref(card.number)}  ${column || "(no column)"}  ${card.title}${waits}  ${card.url}`;
}

// A card's relations of one kind, in a line; nothing when it has none.
function relations(heading: string, related: Related[]): string[] {
  if (related.length === 0) return [];
  return [`${heading}: ${related.map(relatedLine).join(" · ")}`];
}

function relatedLine(card: Related): string {
  const done = card.closed ? " (done)" : "";
  return `${ref(card.number)} ${card.title}${done}`;
}

function ref(number: number): string {
  return `#${String(number)}`;
}

// The new card's text, saying which card it was noticed on.
function withFoundWhile(text: string, from: number | null): string {
  const said = text.trim();
  if (from === null) return said;
  const found = `Found while working on ${ref(from)}.`;
  return said ? `${said}\n\n${found}` : found;
}

function numberOf(text: string | undefined): number {
  if (!isCardNumber(text)) throw new Refused("Give the card's number.");
  return Number(text.replace(/^#/, ""));
}

// A card's number: 7 or #7.
export function isCardNumber(text: string | undefined): text is string {
  return text !== undefined && /^#?[1-9]\d*$/.test(text.trim());
}

function stageOrRefuse(name: string) {
  const stage = stageNamed(name);
  if (!stage)
    throw new Refused(
      `“${name}” is not a stage: backlog, ready, doing, review or done.`,
    );
  return stage;
}

function textOf(options: Options): string {
  const file = options["body-file"];
  if (file) return readFileSync(file, "utf8");
  return options.body ?? "";
}

// Whether the branch is on the repository's origin. Git never waits for a
// password here (it would hang the command): it answers within half a minute.
function pushed(project: string, branch: string): boolean {
  const ran = spawnSync(
    GIT,
    ["-C", project, "ls-remote", "--heads", "origin", branch],
    {
      encoding: "utf8",
      timeout: 30_000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    },
  );
  return ran.status === 0 && ran.stdout.trim().length > 0;
}
