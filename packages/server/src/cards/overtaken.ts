// A card a newer decision has overtaken: what the readiness check
// (readiness.ts) is asked about it, what its answer says, the question on the
// card, and from when on a decision counts.

import { logEvent, whereOf } from "@software-factory/core";

import { askedMarks, jsonAfter } from "./answer-line.ts";
import type { Cards } from "./cards.ts";

export const OVERTAKEN = "OVERTAKEN:";

export const OVERTAKEN_RULE = [
  [
    "Decide whether a newer decision has overtaken the card.",
    "Under the plan stands what the project wrote down since the card's text was written: changes to its decision records, shared memory, feature pages and lists of what must always work.",
  ].join(" "),
  [
    "It is overtaken only when the card asks for something that one of these changes now says otherwise.",
    "A change that only describes what is built, agrees with the card or is about something else is not.",
    "A card that says it means to change that rule is not either. When unsure, it is not.",
  ].join(" "),
  [
    `When it is overtaken, your last line is ${OVERTAKEN} followed on the same line by JSON with the fields "question", "why" and "more".`,
    "The question is one short question in plain everyday words that names the newer decision and asks whether the card should change to match it or be built as written; never whether to drop it.",
    "Why: one or two sentences with what the card asks, what was decided since, and the date.",
    "More: the rest, every such decision with its date and file.",
    "This goes before every other last line but Kobble's.",
  ].join(" "),
];

// What is said under the question, what is behind Read more, and where (for
// the log).
export type Overtaken = { why: string; more: string; project: string };

export function overtakenIn(
  line: string,
  project: string,
): { question: string; overtaken: Overtaken } | null {
  const [question, why = "", more = ""] = jsonAfter(line, OVERTAKEN, [
    "question",
    "why",
    "more",
  ]);
  return question ? { question, overtaken: { why, more, project } } : null;
}

// The mark the page reads the ready answers by, in the reader's language, and
// an earlier hold is found by.
const MARK = '"overtaken":true';

function note(question: string, { why, more }: Overtaken): string {
  return [
    "A newer decision overtook this card, so it is not in To do:",
    "",
    question,
    ...(why ? ["", why] : []),
    "",
    "Answer here or on the Factory page, then the card goes to To do. **Close card** drops it.",
    "",
    ...askedMarks({
      about: "A newer decision overtook this",
      where: why,
      more,
      question,
      kind: "decide",
      answers: [
        {
          key: "match",
          answer: "Change it to match the newer decision",
          means: "It goes to To do, and Bolt follows what was decided since.",
        },
        {
          key: "written",
          answer: "Build it as written",
          means: "Your card wins.",
        },
      ],
      suggested: "match",
      overtaken: true,
    }),
  ].join("\n");
}

// The question on the card, and the card stuck in the backlog.
export async function holdOvertaken(
  cards: Cards,
  number: number,
  question: string,
  overtaken: Overtaken,
): Promise<void> {
  await cards.comment(number, note(question, overtaken));
  await cards.markStuck?.(number, true);
  await cards.move(number, "backlog");
  logEvent({
    what: "card.held",
    why: "A newer decision overtook it: the owner is asked",
    ...whereOf(overtaken.project),
    card: number,
  });
}

// The question of a card that waits in the backlog, held for a newer
// decision; null for any other, also when the board cannot say.
export async function overtakenAsked(
  cards: Cards,
  number: number,
): Promise<string | null> {
  return await Promise.resolve()
    .then(async () => {
      const card = await cards.show(number);
      if (card.stage !== "backlog") return null;
      const note = card.comments.findLast((one) => one.body.includes(MARK));
      const ask =
        note && /software-factory:ask\n(.*)\n-->/.exec(note.body)?.[1];
      return ask ? (JSON.parse(ask) as { question: string }).question : null;
    })
    // The card then reads as sent: its question is still in Your turn.
    .catch(() => null);
}

// From when on a newer decision counts: since the card's text was written
// (`written`, else when the card was made), and since it was last held for
// one, so the owner is not asked about the same decision again. A board that
// cannot say leaves what the caller knows.
export async function writtenAt(
  cards: Cards,
  number: number,
  written?: string,
): Promise<string | undefined> {
  const seen = await Promise.resolve()
    .then(async () => {
      const card = await cards.show(number);
      return {
        from: written ?? card.createdAt,
        held: card.comments.findLast((one) => one.body.includes(MARK))?.at,
      };
    })
    // The board's failure shows where the card is moved next.
    .catch(() => ({ from: written, held: undefined }));
  const { from, held } = seen;
  return held && (!from || Date.parse(held) > Date.parse(from)) ? held : from;
}
