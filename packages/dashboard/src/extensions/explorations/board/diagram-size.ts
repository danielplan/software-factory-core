// How big a diagram is drawn on the board: always whole, never cut. Mermaid
// draws its words at 12 pixels (lib/diagram.ts). A diagram that fits is shown
// at that natural size and the card grows with it, up to a most; a bigger
// one is shrunk to fit that most, keeping its shape, but never below the
// least scale, so its words stay at least 9 pixels; a diagram too big even
// then grows the card further rather than leaving a part out. It opens
// large in a dialog with zoom buttons to read the details. Plain rules, so they
// are checked.

export type Size = { width: number; height: number };

// The card's width before the picture is drawn, and for a small one.
export const LEAST_CARD = 380;
// The most the card grows to with the picture at its natural size (wider
// than any other card, so it reads; the board's layout makes room for it).
export const MOST_CARD = 1100;
// The most the picture is tall before it is shrunk.
export const MOST_HEIGHT = 800;
// The least scale: Mermaid's 12-pixel words drawn at 9.
export const LEAST_SCALE = 9 / 12;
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

// The card's width, the picture's size on it (all of it) and its scale.
export function shownOnCard(natural: Size | null): {
  card: number;
  shown: Size | null;
  scale: number;
} {
  if (!natural) return { card: LEAST_CARD, shown: null, scale: 1 };
  const scale = Math.max(
    LEAST_SCALE,
    fitting(natural, { width: MOST_CARD - AROUND, height: MOST_HEIGHT }),
  );
  const shown = {
    width: Math.round(natural.width * scale),
    height: Math.round(natural.height * scale),
  };
  return {
    card: Math.max(LEAST_CARD, shown.width + AROUND),
    shown,
    scale,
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
