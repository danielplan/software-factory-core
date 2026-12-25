// A card is Ready only when no owner decision is left. When a plan is agreed
// (a hand-off, or `card agree`), a small judgement reads it for what is still
// the owner's to decide: a step that says the owner decides, open points that
// block the build, a question to the owner. It reads the meaning, never
// words, and ends with `READY` or `OWNER: <question>`. With a question, the
// card does not go to Ready: the question goes on it and it waits in the
// backlog, stuck, as a card the builder asks about does (the owner's answer
// on the Factory page, or a comment and a move to To do, hands it back).
// A check that cannot answer lets the card through: the builder still stops
// at the start when it meets a decision of the owner's (factory/board.md).

import { randomUUID } from "node:crypto";

import type { Claude } from "@software-factory/core";

import { inLanguage } from "../language.ts";
import type { Cards } from "./cards.ts";

// The question the owner still has to answer for this plan; null when none
// is left (or the check could not tell).
export type OwnerCheck = (plan: string) => Promise<string | null>;

// The cards held for an answer, each with its question.
export type Waiting = { number: number; question: string }[];

// The points a team left to the builder as they sent a plan stand in it under
// these words (explorations/last-read.ts). They read as open, but the team has
// decided who settles them: the check is not given them.
export const LEFT_TO_BOLT = "**Left to Bolt to decide:**";
const LEFT_BLOCK =
  /\*\*Left to Bolt to decide:\*\*\s*\n(?:(?:- .*(?:\n|$))+|.+(?:\n|$))/g;

const TIME_LIMIT_MS = 2 * 60_000;
const OWNER = "OWNER:";

const RULE = [
  "You read the plan of a card before the factory's builder takes it. The builder works alone, for a long time, and cannot ask anyone.",
  "Decide whether the plan still leaves something to the owner: a step that says the owner decides or chooses, open points or questions that block the build, a question put to the owner, a choice between options that the plan does not settle.",
  "A detail the builder can decide itself and that is cheap to change later is not an owner decision. A choice the plan already made is not one either.",
  "What the owner left to Bolt, the builder, to decide is settled: never ask it again.",
  "Judge by what the plan means, not by which words it uses. You may write a short reason first.",
  `Your last line is exactly READY when nothing is left to the owner, or ${OWNER} followed by the one question the owner has to answer, in plain everyday words. Keep READY and ${OWNER} as written, in English.`,
].join("\n");

// The check, asked of Claude with no tools.
export function ownerCheck(claude: Claude, cwd: string): OwnerCheck {
  return async (plan) => {
    const result = await claude
      .run({
        agent: "support",
        cwd,
        prompt: `The plan:\n\n${plan.replaceAll(LEFT_BLOCK, "")}`,
        readOnly: true,
        tools: [],
        instructions: inLanguage(RULE),
        session: { id: randomUUID(), resume: false },
        once: true,
        timeLimitMs: TIME_LIMIT_MS,
        onActivity: () => {},
      })
      .catch(() => null);
    return result?.ok ? questionIn(result.text) : null;
  };
}

// The question on the answer's last line; none for READY, or for a last line
// that is neither.
function questionIn(answer: string): string | null {
  const last = answer.trim().split(/\r?\n/).at(-1)?.trim() ?? "";
  if (!last.toUpperCase().startsWith(OWNER)) return null;
  return last.slice(OWNER.length).trim() || null;
}

// The question on the card, as a factory's note the page shows with its
// answer box (the same marks the builder's question carries: see
// extensions/factory/builder/protocol.ts), and the card stuck in the
// backlog.
export async function holdForOwner(
  cards: Cards,
  number: number,
  question: string,
): Promise<void> {
  await cards.comment(number, questionNote(question));
  await cards.markStuck?.(number, true);
  await cards.move(number, "backlog");
}

function questionNote(question: string): string {
  const ask = {
    about: "A decision the plan leaves to you",
    where: "Before the build: the card is not in To do yet",
    question,
    answers: [],
    suggested: null,
  };
  return [
    "The plan still leaves a decision to you, so the card is not ready to build yet:",
    "",
    question,
    "",
    "Answer here or on the Factory page, then the card goes to To do.",
    "",
    `<!-- software-factory:ask\n${JSON.stringify(ask)}\n-->`,
    "",
    "<!-- software-factory:question -->",
  ].join("\n");
}

// Ready, or held for the owner: the question when held.
export async function readyOrHold(
  cards: Cards,
  number: number,
  plan: string,
  check: OwnerCheck | undefined,
): Promise<string | null> {
  const question = check ? await check(plan) : null;
  if (question) await holdForOwner(cards, number, question);
  else await cards.move(number, "todo");
  return question;
}
