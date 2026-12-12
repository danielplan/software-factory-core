// The Expert's points in a page's chat, and where each one sits in it.

import type { ExplorationPage } from "@/api/client";

import type { Point } from "./expert-face";

// Every point the Expert raised, as the chat keeps them.
export function pointsOf(page: ExplorationPage): Point[] {
  return [...page.talk.messages, ...page.talk.after].flatMap((one) =>
    one.point ? [one.point] : [],
  );
}

// The element a label links back to.
export function pointAnchor(point: string): string {
  return `point-${point}`;
}
