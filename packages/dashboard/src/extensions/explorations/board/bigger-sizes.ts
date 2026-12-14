// The sizes Bigger shows a prototype at (a device's width, in CSS pixels)
// and how a page or a device is fitted to the panel: shrunk to fit, never
// zoomed in, so it looks as on a real device.

import type { ScreenKind } from "./screen-kind.ts";

export type Size = "phone" | "tablet" | "laptop" | "desktop";

export const SIZE_WIDTH: Record<Size, number> = {
  phone: 390,
  tablet: 768,
  laptop: 1280,
  desktop: 1440,
};

// A device's height, for the sizes that show in a device's frame (a phone
// product's phone and tablet).
export const DEVICE_HEIGHT: Partial<Record<Size, number>> = {
  phone: 844,
  tablet: 1024,
};

// The thin top bar of a browser window.
export const BROWSER_BAR = 28;

// A computer's product offers every size; a phone's, a phone and a tablet.
export function sizesFor(kind: ScreenKind): Size[] {
  return kind === "phone"
    ? ["phone", "tablet"]
    : ["phone", "tablet", "laptop", "desktop"];
}

export function firstSize(kind: ScreenKind): Size {
  return kind === "phone" ? "phone" : "laptop";
}

// The room the panel has for the device, in pixels.
export type Room = { width: number; height: number };

// Never above 100%; nothing (0) until the room is measured.
function fit(wanted: number): number {
  return Number.isFinite(wanted) ? Math.max(0, Math.min(1, wanted)) : 0;
}

// A page in a browser window: laid out at the size's width, shrunk when the
// panel is narrower, and as tall as the room shows at that scale.
export function browserFit(width: number, room: Room) {
  const scale = fit(room.width / width);
  return {
    scale,
    bar: BROWSER_BAR,
    page: {
      width,
      height: scale > 0 ? (room.height - BROWSER_BAR) / scale : 0,
    },
    shown: { width: width * scale, height: room.height },
  };
}

// A page of a device's own size in its frame (`rim` on each side), shrunk as
// a whole to fit the room both ways, so the app keeps its layout.
export function deviceFit(page: Room, rim: number, room: Room) {
  const scale = fit(
    Math.min(
      (room.width - 2 * rim) / page.width,
      (room.height - 2 * rim) / page.height,
    ),
  );
  return {
    scale,
    page,
    shown: {
      width: page.width * scale + 2 * rim,
      height: page.height * scale + 2 * rim,
    },
  };
}
