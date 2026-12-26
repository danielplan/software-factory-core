// The plan's text in the pieces the page shows differently: a picture of a
// card (`![caption](card:ID)`) and the folded part for Bolt
// (`<details><summary>…</summary>…</details>`); the rest is plain Markdown.

import type { ExplorationPage } from "../../api/client.ts";
import { pictureOf } from "./board/history-rows.ts";
import { isAppCard } from "./running.ts";

type Thing = ExplorationPage["board"]["things"][number];
type Card = Extract<Thing, { kind: "card" }>;

// The last picture taken of the app a card runs; null when none was.
export function appPicture(
  card: Pick<Card, "key" | "history">,
  exploration: string,
): string | null {
  const taken = (card.history ?? []).findLast(
    (version) => (version.pictures?.length ?? 0) > 0,
  );
  if (!card.key || !taken) return null;
  return pictureOf(exploration, card.key, taken, taken.pictures?.[0] ?? "");
}

// What a plan's picture shows: the card's content, or, for a card that runs
// the app, the last picture taken of it.
export function planPicture(
  things: Thing[],
  id: string,
  exploration: string,
):
  | { kind: "card"; card: Card }
  | { kind: "app"; card: Card; src: string }
  | null {
  const card = things.find((one) => one.id === id);
  if (card?.kind !== "card") return null;
  if (!isAppCard(card)) return { kind: "card", card };
  const src = appPicture(card, exploration);
  return src ? { kind: "app", card, src } : { kind: "card", card };
}

export type PlanPiece =
  | { kind: "text"; text: string }
  | { kind: "card"; caption: string; card: string }
  | { kind: "folded"; text: string };

const PIECE =
  /!\[([^\]\n]*)\]\(card:([\w-]+)\)|<details>\s*<summary>[^<]*<\/summary>([\s\S]*?)(?:<\/details>|$)/g;

export function piecesOf(plan: string): PlanPiece[] {
  const pieces: PlanPiece[] = [];
  const words = (from: number, to: number = plan.length) => {
    const text = plan.slice(from, to).trim();
    if (text) pieces.push({ kind: "text", text });
  };
  let at = 0;
  for (const found of plan.matchAll(PIECE)) {
    words(at, found.index);
    const [all, caption, card, folded] = found;
    if (card) pieces.push({ kind: "card", caption: caption ?? "", card });
    else pieces.push({ kind: "folded", text: (folded ?? "").trim() });
    at = found.index + all.length;
  }
  words(at);
  return pieces;
}
