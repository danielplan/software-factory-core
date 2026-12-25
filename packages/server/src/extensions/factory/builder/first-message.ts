// What an agent step is told first: its short page (build/ or try-it/, the
// project's own on top), the card, and the facts it can't know, only those
// that apply. Nothing here says how to go about the work.

import { join } from "node:path";

import { branchOf } from "../../../cards/cards.ts";
import { type GuideFile, writeGuide } from "../../../skill-folder.ts";
import { FACTORY_FOLDER } from "@software-factory/core";
import { pageFileOf } from "./page-file.ts";
import { type StepKind, WORDS } from "./step-tools.ts";

// Where a step's pages are written for its session to read.
export const guideFolderOf = (copy: string, step: StepKind) =>
  join(copy, FACTORY_FOLDER, "scratch", "guides", step);

export type FirstMessage = {
  step: StepKind;
  card: { number: number };
  copy: string;
  // The step's files (skill-folder.ts).
  guide: GuideFile[];
  // What this step is for, when it is not the whole card: a clash, red
  // tests; with the page it is pointed to.
  task?: { says: string; page?: string };
  // The card as it stands, with its conversation.
  cardText: string;
  // Facts for this step, each a section of its own; empty ones are left out.
  facts: string[];
  // What came back from the step before.
  report?: string | null;
};

const body = (text: string) =>
  text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();

// The page itself, and where the pages it names are.
function guideSection({ step, copy, guide }: FirstMessage): string {
  const folder = guideFolderOf(copy, step);
  writeGuide(guide, folder);
  const [skill, ...pages] = guide;
  const where = pages.map((one) => `\`${join(folder, one.name)}\``).join(", ");
  return [body(skill?.text ?? ""), where ? `The pages: ${where}.` : ""]
    .filter(Boolean)
    .join("\n\n");
}

function ownPage(message: FirstMessage): string {
  const page = message.task?.page;
  return page
    ? ` Read \`${join(guideFolderOf(message.copy, message.step), page)}\`.`
    : "";
}

function cantKnow({ card, copy }: FirstMessage): string {
  const page = pageFileOf(copy, card.number);
  return `## What you can't know

- Your copy is \`${copy}\`, on branch \`${branchOf(card.number)}\`. Other cards are built at the same time in other copies: never touch theirs, and never stop a program you didn't start.
- The card's page is \`${page}\`; \`note\` writes it. Its pictures go beside it, named \`issue-${String(card.number)}-<what>.png\`.
- The factory does every push and everything on GitHub: commit, never \`git push\` or \`gh\`. Never begin a command with \`cd\`.
- Try things in \`${join(copy, FACTORY_FOLDER, "scratch")}\`, which git ignores; a folder outside your copy is refused.`;
}

function endSection({ step }: FirstMessage): string {
  const words = WORDS[step].map((one) => "`" + one + "`").join(", ");
  return `## Your answer

Call \`done\` with one word (${words}) as your last act, or \`ask\` when a person is needed. Kobble reads only that word, the ticks on the page and your question, never your last words.`;
}

export function firstMessage(message: FirstMessage): string {
  const { task, report, cardText, facts } = message;
  return [
    "You are the software factory, started on the owner's computer while nobody watches.",
    guideSection(message),
    task ? `## This time\n\n${task.says}${ownPage(message)}` : "",
    report ? `## What came back to this step\n\n${report}` : "",
    cardText,
    cantKnow(message),
    ...facts,
    endSection(message),
  ]
    .filter(Boolean)
    .join("\n\n");
}
