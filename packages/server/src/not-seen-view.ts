// What a card in Review says about its feature check, as the server and the
// page both know it (api.ts). The marks that carry it in a note are the
// builder's (extensions/factory/builder/review-marks.ts).

export const ANSWER_KINDS = [
  "ready",
  "safe",
  "try-first",
  "check-again",
  "broken",
] as const;
export type AnswerKind = (typeof ANSWER_KINDS)[number];

// `say`: one or two plain sentences, what is wrong or was not seen and what
// could happen if it is merged anyway (empty: the page words it from the
// card's counts). `tryReal`: for "check-again", what the check is to try for
// real. `tried`: the owner said they tried it and it works.
export type ReviewAnswer = {
  kind: AnswerKind;
  say: string;
  tryReal: string;
  tried: boolean;
};

// What the board card says: how many were not seen, of how many promises
// (null when there is no proof list to count in), the first one's words, and
// the card's answer (null for a card with no feature check).
export type NotSeenSummary = {
  count: number;
  of: number | null;
  line: string;
  answer: ReviewAnswer | null;
};
