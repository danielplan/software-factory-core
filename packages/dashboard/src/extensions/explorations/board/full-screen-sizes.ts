// The screens full screen shows a prototype at: filling the window, or a
// device drawn around its own size, shrunk as a whole to fit and never
// enlarged. The tablet lies on its side.

import type { ScreenKind } from "./screen-kind.ts";
import type { Room } from "./bigger-sizes.ts";

export type Device = "phone" | "tablet" | "laptop" | "desktop";
export type Screen = "fit" | Device;

type Spec = {
  width: number;
  height: number;
  // The dark rim around the screen.
  rim: number;
  // A phone's status bar, above the app.
  statusBar: number;
  // What hangs below the device: a laptop's base, a desktop's stand.
  foot: number;
  // How far the foot sticks out on each side.
  side: number;
};

export const DEVICES: Record<Device, Spec> = {
  phone: {
    width: 390,
    height: 844,
    rim: 12,
    statusBar: 46,
    foot: 0,
    side: 0,
  },
  tablet: {
    width: 1024,
    height: 768,
    rim: 26,
    statusBar: 0,
    foot: 0,
    side: 0,
  },
  laptop: {
    width: 1280,
    height: 800,
    rim: 22,
    statusBar: 0,
    foot: 24,
    side: 84,
  },
  desktop: {
    width: 1440,
    height: 810,
    rim: 22,
    statusBar: 0,
    foot: 88,
    side: 0,
  },
};

// The room kept free around a device.
const AIR = 40;

export function screensFor(kind: ScreenKind): Screen[] {
  return kind === "phone"
    ? ["phone", "tablet"]
    : ["fit", "phone", "tablet", "laptop", "desktop"];
}

export function firstScreen(kind: ScreenKind): Screen {
  return kind === "phone" ? "phone" : "fit";
}

// Where a device goes in the room: how much smaller, its size with rim and
// status bar (before shrinking), and its top left corner.
export function fitDevice(device: Device, room: Room) {
  const spec = DEVICES[device];
  const outer = {
    width: spec.width + 2 * spec.rim,
    height: spec.height + spec.statusBar + 2 * spec.rim,
  };
  const wanted = Math.min(
    1,
    (room.width - AIR) / (outer.width + 2 * spec.side),
    (room.height - AIR) / (outer.height + spec.foot),
  );
  const scale = Number.isFinite(wanted) ? Math.max(0, wanted) : 0;
  return {
    scale,
    outer,
    rim: spec.rim,
    statusBar: spec.statusBar,
    page: { width: spec.width, height: spec.height },
    left: (room.width - outer.width * scale) / 2,
    top: (room.height - (outer.height + spec.foot) * scale) / 2,
  };
}
