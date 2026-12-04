// The screen a prototype is seen on (decision 0038): a computer's, its page
// at 1280 × 800 shrunk to the card's width, or, for an app on a phone kit
// (an Expo app), a phone's: 390 × 844 at half size in a phone-shaped frame,
// so the app shows its own mobile layout. The server says which on the
// prototype; the board's screen, pictures and lane follow it.

import { createContext, useContext } from "react";

import type { Made } from "./history-rows.ts";

export type ScreenKind = NonNullable<Made["screen"]>;

type Size = { width: number; height: number };

export type ScreenFrame = {
  phone: boolean;
  // The page the app is laid out on.
  page: Size;
  // How much smaller it shows on the card.
  scale: number;
  // Its size on the card, with the phone's frame around it.
  shown: Size;
};

// The card's inside width (nodes.ts: 520, less its padding and border).
const WIDE = 492;
// The phone's frame around its screen, on each side.
export const BEZEL = 6;
const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };
const HALF = 0.5;

export const FRAMES: Record<ScreenKind, ScreenFrame> = {
  desktop: {
    phone: false,
    page: DESKTOP,
    scale: WIDE / DESKTOP.width,
    shown: {
      width: WIDE,
      height: Math.round((DESKTOP.height * WIDE) / DESKTOP.width),
    },
  },
  phone: {
    phone: true,
    page: PHONE,
    scale: HALF,
    shown: {
      width: PHONE.width * HALF + 2 * BEZEL,
      height: PHONE.height * HALF + 2 * BEZEL,
    },
  },
};

export const ScreenContext = createContext<ScreenKind | undefined>(undefined);

// The screen of the prototype around: a computer's unless it says phone.
export function useScreenFrame(): ScreenFrame {
  return FRAMES[useContext(ScreenContext) ?? "desktop"];
}

// A phone's frame: rounded, dark around the screen; a computer's: a card.
export function frameClass(frame: ScreenFrame): string {
  return frame.phone
    ? "justify-self-center rounded-[28px] border-[6px] border-[#1d2230] bg-[#1d2230] shadow-[0_8px_24px_-14px_rgb(20_24_36/0.55)]"
    : "rounded-[9px]";
}
