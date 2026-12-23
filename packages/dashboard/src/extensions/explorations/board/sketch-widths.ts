// How wide each sketch's card is on the board (core: sketchCardWidth). Each
// frame says what its sketch needs; the ways of one choice still open, which
// stand in one column, all take the widest one's width.

import { createContext } from "react";

import {
  HTML_DRAWING_MOST,
  HTML_FRAME_WIDTH,
  sketchCardWidth,
} from "../../../../../core/src/kobble/drawing-document.ts";

export type SketchNeed = { need: number; way: boolean };

// Room beside a card that fills a narrow screen.
const BESIDE = 24;

export function cardWidthOf(
  needs: ReadonlyMap<string, SketchNeed>,
  id: string,
  screen: number,
): number {
  const own = needs.get(id);
  const shared = own?.way
    ? [...needs.values()].filter((one) => one.way).map((one) => one.need)
    : [own?.need ?? HTML_FRAME_WIDTH];
  return sketchCardWidth(
    Math.max(...shared),
    Math.min(HTML_DRAWING_MOST, screen - BESIDE),
  );
}

export type SketchWidths = {
  widthOf: (id: string) => number;
  // A sketch's need, said by its frame; null when its card is gone.
  say: (id: string, one: SketchNeed | null) => void;
};

export const SketchWidthsContext = createContext<SketchWidths>({
  widthOf: () => sketchCardWidth(HTML_FRAME_WIDTH),
  say: () => undefined,
});
