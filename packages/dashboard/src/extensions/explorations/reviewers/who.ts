// The reviewers around the table, as the page draws them: the UI expert
// with round glasses, the tech expert with a hard hat, the product expert
// with a bowler, and the test user
// (Mimic, the tester, with its cap), who tries a prototype as a persona.

import type { ExplorationPage } from "@/api/client";
import type { KoboldHat } from "@/components/kobold-face";

export type ReviewerId = "ui" | "tech" | "product";
export type SeatId = ReviewerId | "test";
export type Review = ExplorationPage["reviews"][number];

export const SEATS: Record<SeatId, { hat: KoboldHat; color: string }> = {
  ui: { hat: "glasses", color: "#6d4ad8" },
  tech: { hat: "hardhat", color: "#c2410c" },
  product: { hat: "bowler", color: "#15803d" },
  test: { hat: "cap", color: "#e64f86" },
};

// The look a reviewer is at now, or its last one.
export function lastOf(page: ExplorationPage, by: ReviewerId): Review | null {
  return page.reviews.findLast((one) => one.by === by) ?? null;
}

// A raised hand the team has not seen yet.
export const handUp = (review: Review | null) =>
  review !== null && !review.seen && review.status !== "failed";

// How many notes still wait for the team, and hands still up: the count on
// the Reviews button.
export function waiting(page: ExplorationPage): number {
  // A panel look's notes count only when they made its short list.
  const listed = new Set(
    page.rounds.flatMap((round) =>
      round.points.map((point) => `${point.review}#${String(point.n)}`),
    ),
  );
  return page.reviews.reduce(
    (sum, one) =>
      sum +
      one.notes.filter(
        (note) =>
          note.state === "open" &&
          (!one.round || listed.has(`${one.id}#${String(note.n)}`)),
      ).length +
      (one.status === "asking" ? 1 : 0),
    0,
  );
}

// The thing a look was called to, in a few words.
export function targetOf(
  page: ExplorationPage,
  on: string | null,
): string | null {
  if (!on) return null;
  const thing = page.board.things.find((one) => one.id === on);
  if (!thing) return on;
  if (thing.kind === "prototype") return thing.key;
  if ("title" in thing) return thing.title;
  if (thing.kind === "note") return thing.text;
  return on;
}
