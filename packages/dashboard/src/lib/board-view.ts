// Where the board looks when it fits its things: all of them, clear of the
// toolbar at the bottom, at most at full size. A board too big to fit at a
// zoom people can read opens at that zoom on its top-left corner (where the
// problem is), and the rest is a drag away.

type Rect = { x: number; y: number; width: number; height: number };
type View = { x: number; y: number; zoom: number };

// Below this the cards' words are too small to read.
export const READABLE_ZOOM = 0.7;
// Room around the things, and more at the bottom for the toolbar.
export const FIT_PAD = { side: 24, bottom: 88 };

export function fittedView(bounds: Rect, width: number, height: number): View {
  const room = {
    width: Math.max(1, width - 2 * FIT_PAD.side),
    height: Math.max(1, height - FIT_PAD.side - FIT_PAD.bottom),
  };
  const fits = Math.min(
    room.width / Math.max(1, bounds.width),
    room.height / Math.max(1, bounds.height),
  );
  const zoom = Math.min(1, Math.max(READABLE_ZOOM, fits));
  if (fits >= READABLE_ZOOM) {
    // Centred in the room left by the toolbar.
    return {
      zoom,
      x:
        FIT_PAD.side + (room.width - bounds.width * zoom) / 2 - bounds.x * zoom,
      y:
        FIT_PAD.side +
        (room.height - bounds.height * zoom) / 2 -
        bounds.y * zoom,
    };
  }
  return {
    zoom,
    x: FIT_PAD.side - bounds.x * zoom,
    y: FIT_PAD.side - bounds.y * zoom,
  };
}
