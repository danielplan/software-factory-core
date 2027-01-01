// A card is Ready only when the builder can finish it. Before it goes to To
// do (a hand-off, `card agree`, Signals' hand-off), a small judgement reads
// its plan for three things. Whether a newer decision has overtaken it: what
// main got since the card's text was written, in the places where decisions
// are written down (written-since.ts). Whose it is: a problem only Kobble itself can fix
// (its steps, tools, checks or pages) is not the project's to build, so it is
// reported to Kobble (feedback/sender.ts) and never enters the line. And,
// where a plan was agreed, what is still the owner's to decide: a step that
// says the owner decides, open points that block the build, a question to the
// owner. It reads the meaning, never words, and ends with `READY`,
// `OVERTAKEN: <words>`, `OWNER: <question>` or `KOBBLE: <words>`. A card held waits in the backlog,
// stuck, as a card the builder asks about does (the owner's answer on the
// Factory page, or a comment and a move to To do, hands it back). A check that
// cannot answer lets the card through: the builder still stops at the start
// when it meets a decision of the owner's or a problem of Kobble's.

import { randomUUID } from "node:crypto";

import { type Claude, logEvent, whereOf } from "@software-factory/core";

import { finishBlock } from "./finish-mark.ts";
import type { ToKobble } from "../feedback/sender.ts";
import { inLanguage } from "../language.ts";
import { isKobbleSource } from "../updates/running-kobble.ts";
import { after, askedMarks, jsonAfter } from "./answer-line.ts";
import type { Cards } from "./cards.ts";
import {
  holdOvertaken,
  type Overtaken,
  OVERTAKEN,
  OVERTAKEN_RULE,
  overtakenIn,
  writtenAt,
} from "./overtaken.ts";
import { writtenSince } from "./written-since.ts";

// What Kobble's board is told: in general words, nothing of the team's.
type KobbleWords = { title: string; what: string; expected: string };

// A problem that is Kobble's: its words, and where the post is; without one,
// why nothing was sent.
export type KobbleStop = KobbleWords & {
  sent: string | null;
  unsent: "off" | "failed" | null;
  project: string;
};

// Why a card may not go to To do.
export type Held =
  { question: string; overtaken?: Overtaken } | { kobble: KobbleStop };

// `since`: when the card's text was written; only what was decided since
// counts, and without it a newer decision is not asked about.
// `onlyOvertaken`: only that, for text added to a card that is there already.
export type Asked = Partial<{
  since: string | undefined;
  onlyOvertaken: boolean;
}>;

// Null: it may (also when the check could not tell).
export type ReadyCheck = (plan: string, asked?: Asked) => Promise<Held | null>;

// The cards held, each with why.
export type Waiting = ({ number: number } & Held)[];

// The points a team left to the builder as they sent a plan stand in it under
// these words (explorations/last-read.ts). With them the team chose "Let Bolt
// decide": whatever the plan still calls open is settled by that, also where
// its own parts say so, and the plan is not checked for an owner decision.
export const LEFT_TO_BOLT = "**Left to Bolt to decide:**";

const TIME_LIMIT_MS = 2 * 60_000;
const OWNER = "OWNER:";
const KOBBLE = "KOBBLE:";

const INTRO =
  "You read the plan of a card before the factory's builder takes it. The builder works alone, for a long time, and cannot ask anyone.";

const KOBBLE_RULE = [
  "Decide whose problem it is. Kobble is the factory tool that builds this project's cards: its own steps, tools, permission rules, checks and pages come in a package the project installs and cannot change.",
  [
    "It is Kobble's only when the problem can be fixed by changing Kobble itself and nothing else.",
    "Whatever the project can change (its own code, settings, hooks or guides, also those that steer the factory) is the project's, however much it sounds like Kobble.",
    "A product that merely has a board, cards, a factory or agents of its own is the project's too. When unsure, it is the project's.",
  ].join(" "),
  [
    `When it is Kobble's, your last line is ${KOBBLE} followed on the same line by JSON with the fields "title", "what" (what Kobble did) and "expected".`,
    "It goes to a public board: write these three in English and in general words, with no names of the company, its products, customers or people, no product data, code or paths.",
  ].join(" "),
];

const OWNER_RULE = [
  "Decide whether the plan still leaves something to the owner: a step that says the owner decides or chooses, open points or questions that block the build, a question put to the owner, a choice between options that the plan does not settle.",
  "A detail the builder can decide itself and that is cheap to change later is not an owner decision. A choice the plan already made is not one either.",
  `When something is left to the owner, your last line is ${OWNER} followed by the one question the owner has to answer, in plain everyday words.`,
];

type Checking = {
  claude: Claude;
  cwd: string;
  // Reports what is Kobble's; answers where the post is, null when the team
  // has not switched sending on.
  toKobble: ToKobble;
  // Also asked what is left to the owner: where a plan was agreed.
  owner?: boolean;
};

// What one run is asked; `changed`: what was written down since, empty when
// a newer decision is not asked about.
type Questions = { owner: boolean; kobble: boolean; changed: string };

function rule({ kobble, owner, changed }: Questions): string {
  return [
    INTRO,
    ...(kobble ? KOBBLE_RULE : []),
    ...(changed ? OVERTAKEN_RULE : []),
    ...(owner ? OWNER_RULE : []),
    "Judge by what the plan means, not by which words it uses. You may write a short reason first.",
    `Otherwise your last line is exactly READY. Keep READY, ${OWNER}, ${OVERTAKEN} and ${KOBBLE} as written, in English.`,
  ].join("\n");
}

// The check, asked of Claude with no tools. In Kobble's own repository its
// problems are the work, so whose it is is not asked there.
export function readyCheck(options: Checking): ReadyCheck {
  return async (plan, asked = {}) => {
    const questions = await questionsOf(options, plan, asked);
    if (!questions) return null;
    const result = await options.claude
      .run({
        agent: "support",
        cwd: options.cwd,
        prompt: promptOf(plan, asked.since, questions.changed),
        readOnly: true,
        tools: [],
        instructions: inLanguage(rule(questions)),
        session: { id: randomUUID(), resume: false },
        once: true,
        timeLimitMs: TIME_LIMIT_MS,
        onActivity: () => {},
      })
      // A run that fails lets the card through (above).
      .catch(() => null);
    if (!result?.ok) return null;
    return await heldBy(result.text, questions, options);
  };
}

// Which of the three are asked; null when none is.
async function questionsOf(
  { cwd, owner: agreed }: Checking,
  plan: string,
  { since, onlyOvertaken = false }: Asked,
): Promise<Questions | null> {
  const owner =
    !onlyOvertaken && agreed !== false && !plan.includes(LEFT_TO_BOLT);
  const kobble = !onlyOvertaken && !isKobbleSource(cwd);
  const changed = since ? await writtenSince(cwd, since) : "";
  return owner || kobble || changed ? { owner, kobble, changed } : null;
}

// What the answer's last line holds the card for.
async function heldBy(
  text: string,
  { owner, kobble, changed }: Questions,
  { cwd, toKobble }: Checking,
): Promise<Held | null> {
  const last = text.trim().split(/\r?\n/).at(-1)?.trim() ?? "";
  const words = kobble ? kobbleWords(last) : null;
  if (words) return { kobble: await reported(words, toKobble, cwd) };
  const newer = changed ? overtakenIn(last, cwd) : null;
  if (newer) return newer;
  const question = owner ? after(last, OWNER) : null;
  return question ? { question } : null;
}

function promptOf(plan: string, since = "", changed = ""): string {
  const card = `The plan:\n\n${plan}`;
  if (!changed) return card;
  return `${card}\n\nWritten down on main since the card's text was written (${since.slice(0, 10)}), the newest first:\n\n${changed}`;
}

function kobbleWords(line: string): KobbleWords | null {
  const [title, what, expected = ""] = jsonAfter(line, KOBBLE, [
    "title",
    "what",
    "expected",
  ]);
  return title && what ? { title, what, expected } : null;
}

// Sent to Kobble, or why not: a board that does not answer must not lose the
// card.
async function reported(
  words: KobbleWords,
  toKobble: ToKobble,
  project: string,
): Promise<KobbleStop> {
  try {
    const sent = await toKobble({ kind: "bug", ...words });
    return { ...words, sent, unsent: sent ? null : "off", project };
  } catch {
    return { ...words, sent: null, unsent: "failed", project };
  }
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
  return [
    "The plan still leaves a decision to you, so the card is not ready to build yet:",
    "",
    question,
    "",
    "Answer here or on the Factory page, then the card goes to To do.",
    "",
    ...askedMarks({
      about: "A decision the plan leaves to you",
      where: "Before the build: the card is not in To do yet",
      question,
      answers: [],
      suggested: null,
    }),
  ].join("\n");
}

const UNSENT = {
  off: "sending Kobble's problems is switched off",
  failed: "Kobble's feedback board did not answer",
};

// A card that is Kobble's to fix waits in the backlog, stuck: said on it,
// with the post, or with the words to send when nothing was sent.
async function holdForKobble(
  cards: Cards,
  number: number,
  stop: KobbleStop,
): Promise<void> {
  await cards.comment(number, kobbleNote(stop));
  await cards.markStuck?.(number, true);
  await cards.move(number, "backlog");
  logEvent({
    what: "card.held",
    why: stop.sent
      ? "It is Kobble's to fix, not this project's: reported to Kobble"
      : `It is Kobble's to fix, not this project's: not reported, ${UNSENT[stop.unsent ?? "off"]}`,
    ...whereOf(stop.project),
    card: number,
  });
}

function kobbleNote(stop: KobbleStop): string {
  const { title, what, expected, sent } = stop;
  const said = sent
    ? [what, `Reported to Kobble: ${sent}`]
    : [
        `Nothing was sent to Kobble: ${UNSENT[stop.unsent ?? "off"]}. Sprocket can send these words:`,
        `**${title}**`,
        what,
        expected && `**Expected:** ${expected}`,
      ];
  return [
    "This is Kobble's to fix, not this project's, so the card is not in To do.",
    ...said,
    "**Let it try again** on the Factory page builds it anyway; **Close card** drops it.",
    finishBlock({
      result: "factory_problem",
      failed: what,
      tried: "",
      instead: "",
      kobble: { title, what, expected },
      held: true,
      ...(sent ? { sent } : {}),
    }),
    "<!-- software-factory:kobbles -->",
  ]
    .filter(Boolean)
    .join("\n\n");
}

// A card that is to be built: in To do, or held with why. Null: in To do.
export async function toBuild(
  cards: Cards,
  number: number,
  held: Held | null,
): Promise<void> {
  if (!held) await cards.move(number, "todo");
  else if ("kobble" in held) await holdForKobble(cards, number, held.kobble);
  else if (held.overtaken)
    await holdOvertaken(cards, number, held.question, held.overtaken);
  else await holdForOwner(cards, number, held.question);
}

// Ready, or held: why when held. `written`: when the card's text was.
export async function readyOrHold(
  cards: Cards,
  number: number,
  plan: string,
  check: ReadyCheck | undefined,
  written?: string,
): Promise<Held | null> {
  const since = check && (await writtenAt(cards, number, written));
  const held = check ? await check(plan, { since }) : null;
  await toBuild(cards, number, held);
  return held;
}

// What `card agree` answers.
export function agreedSaid(number: number, held: Held | null): string {
  const card = `#${String(number)} has its agreed plan`;
  if (!held)
    return `${card} and is ready: the factory's builder takes it from there.`;
  if ("question" in held)
    return `${card} but is not ready: ${whyAsked(held.overtaken)}. The question is on the card, which waits in the backlog for the answer:\n${held.question}`;
  const { sent } = held.kobble;
  const told = sent
    ? `reported to Kobble: ${sent}`
    : "with the words to send to Kobble on it";
  return `${card} but is not ready: it is Kobble's to fix, not this project's. It waits in the backlog, ${told}.`;
}

const whyAsked = (overtaken: Overtaken | undefined): string =>
  overtaken
    ? "a newer decision overtook it"
    : "it leaves a decision to the owner";
