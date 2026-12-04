// How big a diagram is drawn on the board. Mermaid draws its words at the
// board's own size (diagram.ts), so the picture is shown at its natural
// size, never shrunk: the card grows with it, up to a most; a bigger
// diagram shows its top left part at that same size, and opens whole in a
// large view. Plain rules, so they are checked.

export type Size = { width: number; height: number };

// The card's width before the picture is drawn, and for a small one.
export const LEAST_CARD = 380;
// The most the card grows to, and the most of the picture it shows.
export const MOST_CARD = 760;
export const MOST_HEIGHT = 520;
// The card's padding and outline around the picture, side to side.
const AROUND = 26;

// The picture's natural size, from its viewBox (Mermaid always writes one).
export function naturalSize(svg: string): Size | null {
  const box =
    /viewBox="[\d.eE+-]+[\s,]+[\d.eE+-]+[\s,]+([\d.eE+]+)[\s,]+([\d.eE+]+)"/u.exec(
      svg,
    );
  if (!box) return null;
  const width = Number(box[1]);
  const height = Number(box[2]);
  return width > 0 && height > 0 ? { width, height } : null;
}

// The card's width, the part of the picture it shows (at the natural size)
// and whether some of it is left out.
export function shownOnCard(natural: Size | null): {
  card: number;
  shown: Size | null;
  cut: boolean;
} {
  if (!natural) return { card: LEAST_CARD, shown: null, cut: false };
  const card = Math.min(
    MOST_CARD,
    Math.max(LEAST_CARD, Math.ceil(natural.width) + AROUND),
  );
  const shown = {
    width: Math.min(natural.width, card - AROUND),
    height: Math.min(natural.height, MOST_HEIGHT),
  };
  return {
    card,
    shown,
    cut: shown.width < natural.width || shown.height < natural.height,
  };
}

// The zoom that fits the whole picture into a space, at most its natural
// size.
export function fitting(natural: Size, space: Size): number {
  return Math.min(
    1,
    space.width / natural.width,
    space.height / natural.height,
  );
}
