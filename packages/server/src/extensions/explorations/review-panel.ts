// A panel look: Look at everything. The UI, product and tech experts look at
// the whole board at once, each in a conversation of its own (so each keeps
// its own area and none is anchored on the others), and the team gets one
// short list back: at most three points, the most important first, each one
// expert's note, with the other experts' notes that say the same thing
// folded into it. A short conversation of its own picks and orders them;
// when it cannot, one note from each expert is taken in turn.

import { randomUUID } from "node:crypto";

import type {
  Claude,
  Review,
  ReviewNote,
  Reviewer,
  Reviews,
  Round,
} from "@software-factory/core";
import { z } from "zod";

import { lastJson, REVIEWER_NAMES } from "./review-prompt.ts";

// The experts on the panel, in the order their notes are taken when no
// short list can be made.
export const PANEL: Reviewer[] = ["product", "ui", "tech"];
const MOST = 3;
const PICK_LIMIT_MS = 2 * 60_000;

// What each expert is told when it looks as part of the panel.
export const PANEL_WORDS =
  "This is a panel look (the team pressed Look at everything): the UI, product and tech experts each look at the whole board at once, on their own, and the team gets one short list of at most three points from all of you. Stay in your own area. Do not ask anything back: judge with what you have. Give your notes most important first; nothing is fine when nothing matters.";

export function newRound(reviews: Reviews, called: Round["called"]): Round {
  return {
    id: `P-${String((reviews.rounds ?? []).length + 1)}`,
    called,
    status: "looking",
    started: new Date().toISOString(),
    finished: null,
    reviews: [],
    points: [],
    said: null,
    seen: called !== "hand",
  };
}

// The round's looks once every one of them has finished; null while one
// still looks.
export function finished(reviews: Reviews, round: Round): Review[] | null {
  const looks = reviews.reviews.filter((one) => one.round === round.id);
  if (looks.length < round.reviews.length) return null;
  if (looks.some((one) => one.status === "looking" || one.status === "asking"))
    return null;
  return looks;
}

type Candidate = { ref: string; review: Review; note: ReviewNote };

function candidatesOf(looks: Review[]): Candidate[] {
  return looks.flatMap((review) =>
    review.notes.map((note) => ({
      ref: `${review.id}#${String(note.n)}`,
      review,
      note,
    })),
  );
}

const pickSchema = z.object({
  points: z
    .array(
      z.object({ note: z.string(), also: z.array(z.string()).default([]) }),
    )
    .max(MOST + 2),
  said: z.string().nullable().optional(),
});

// The short list: picked and ordered in a short conversation, or one note
// from each expert in turn when that fails.
export async function shortList(
  claude: Claude,
  cwd: string,
  looks: Review[],
): Promise<Pick<Round, "points" | "said">> {
  const all = candidatesOf(looks);
  if (all.length === 0) return { points: [], said: null };
  if (all.length === 1) return { points: [pointOf(all[0], [])], said: null };
  const result = await claude
    .run({
      cwd,
      prompt: pickPrompt(all),
      readOnly: true,
      tools: [],
      session: { id: randomUUID(), resume: false },
      timeLimitMs: PICK_LIMIT_MS,
      onActivity: () => undefined,
    })
    .catch(() => ({ ok: false as const }));
  const picked =
    result.ok && "text" in result ? pickedOf(all, result.text) : null;
  return picked ?? { points: inTurn(all), said: null };
}

function pickPrompt(all: Candidate[]): string {
  const lines = all.map(
    ({ ref, review, note }) =>
      `- ${ref} (${REVIEWER_NAMES[review.by as Reviewer]}): ${noteWords(note)} (at: ${note.where})`,
  );
  return [
    "Three experts (UI, product, tech) looked at a team's plan and prototype, each on their own. The team is not made of developers and wants one short list, not three.",
    "",
    "Their notes:",
    ...lines,
    "",
    `Pick at most ${String(MOST)} points for the team, the most important first: what would hurt the customers or the business most, or cost most to change later. When two notes say the same thing, keep one and put the other in its "also". Leave out the rest. Never rewrite a note.`,
    "Then one plain sentence for the whole look, in everyday words.",
    "",
    'End with only this JSON: {"points": [{"note": "R-1#2", "also": ["R-3#1"]}], "said": "…"}',
  ].join("\n");
}

function pickedOf(
  all: Candidate[],
  text: string,
): Pick<Round, "points" | "said"> | null {
  const parsed = pickSchema.safeParse(lastJson(text));
  if (!parsed.success) return null;
  const byRef = new Map(all.map((one) => [one.ref, one]));
  const used = new Set<string>();
  const points: Round["points"] = [];
  for (const point of parsed.data.points) {
    const main = byRef.get(point.note);
    if (!main || used.has(main.ref) || points.length >= MOST) continue;
    used.add(main.ref);
    const also = point.also.flatMap((ref) => {
      const one = byRef.get(ref);
      if (!one || used.has(ref)) return [];
      used.add(ref);
      return [one];
    });
    points.push(pointOf(main, also));
  }
  if (points.length === 0) return null;
  return { points, said: parsed.data.said?.trim() || null };
}

// What a note says, and what to do, in a line.
function noteWords(note: ReviewNote): string {
  const todo = note.suggestion ? ` What to do: ${note.suggestion}` : "";
  return `${note.what}${todo}`;
}

// One note from each expert in turn, in the panel's order: every expert's
// first note, then their second, and so on.
function inTurn(all: Candidate[]): Round["points"] {
  const queues = PANEL.map((by) => all.filter((one) => one.review.by === by));
  const deepest = Math.max(...queues.map((queue) => queue.length));
  return Array.from({ length: deepest }, (_, at) =>
    queues.flatMap((queue) => queue.slice(at, at + 1)),
  )
    .flat()
    .slice(0, MOST)
    .map((one) => pointOf(one, []));
}

function pointOf(main: Candidate | undefined, also: Candidate[]) {
  if (!main) throw new Error("A point needs a note.");
  return {
    review: main.review.id,
    n: main.note.n,
    also: also.map((one) => ({ review: one.review.id, n: one.note.n })),
  };
}

// What Doodle hears once the panel looked: the short list, in a few words.
export function panelWords(round: Round, looks: Review[]): string {
  if (round.points.length === 0)
    return "the UI, product and tech experts looked at everything and found nothing that needs the team now.";
  const lines = round.points.map((point, at) => {
    const review = looks.find((one) => one.id === point.review);
    const note = review?.notes.find((one) => one.n === point.n);
    const area = review ? REVIEWER_NAMES[review.by as Reviewer] : "expert";
    return `${String(at + 1)}. (${area}) ${note ? noteWords(note) : ""}`;
  });
  return `the UI, product and tech experts looked at everything; their short list, on the Reviews panel:\n${lines.join("\n")}\nBring up the first point when the team is not in the middle of a decision; one at a time.`;
}
