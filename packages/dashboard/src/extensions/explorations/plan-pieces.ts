// The plan's text in the pieces the page shows differently: a picture of a
// card (`![caption](card:ID)`) and the folded part for Bolt
// (`<details><summary>…</summary>…</details>`); the rest is plain Markdown.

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
