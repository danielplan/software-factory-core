// The app in full screen: filling the window with nothing around it, or
// drawn as the device picked: a phone and a tablet with their dark rim (the
// phone's camera sits in a status bar above the app, never over it), a
// laptop with its base, a desktop screen on its stand.

import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import type { Room } from "./bigger-sizes";
import { type Device, fitDevice, type Screen } from "./full-screen-sizes";
import { useFrameKey } from "./switch-reload";

export function FullScreenApp({
  url,
  title,
  screen,
}: Readonly<{ url: string; title: string; screen: Screen }>) {
  const [room, setRoom] = useState<Room>({ width: 0, height: 0 });
  const measured = useCallback((box: HTMLDivElement | null) => {
    if (!box) return;
    const measure = () => {
      setRoom({ width: box.clientWidth, height: box.clientHeight });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    measure();
    return () => {
      watch.disconnect();
    };
  }, []);
  return (
    <div ref={measured} className="relative size-full overflow-hidden">
      <Framed url={url} title={title} screen={screen} room={room} />
    </div>
  );
}

// One iframe for every screen, so switching the size keeps the page as it is.
function Framed({
  url,
  title,
  screen,
  room,
}: Readonly<{ url: string; title: string; screen: Screen; room: Room }>) {
  const reload = useFrameKey();
  const device = screen === "fit" ? null : screen;
  const fit = device && fitDevice(device, room);
  return (
    <div
      data-screen={screen}
      className={cn("absolute origin-top-left", device && RIMS[device])}
      style={
        fit
          ? {
              width: fit.outer.width,
              height: fit.outer.height,
              padding: fit.rim,
              left: fit.left,
              top: fit.top,
              transform: `scale(${String(fit.scale)})`,
            }
          : { inset: 0 }
      }
    >
      {device === "phone" && fit && <StatusBar rim={fit.rim} />}
      <iframe
        key={reload}
        title={title}
        src={url}
        className={cn("block border-0 bg-card", device && SCREENS[device])}
        style={
          fit
            ? {
                width: fit.page.width,
                height: fit.page.height,
                marginTop: fit.statusBar,
              }
            : { width: "100%", height: "100%" }
        }
      />
      {device && <Extras device={device} />}
    </div>
  );
}

const DARK =
  "bg-[#1b1d24] shadow-[0_0_0_1.5px_#3a3d48,0_26px_50px_-26px_rgb(20_24_36/0.5)]";

const RIMS: Record<Device, string> = {
  phone: cn(DARK, "rounded-[52px]"),
  tablet: cn(DARK, "rounded-[38px]"),
  laptop: cn(DARK, "rounded-t-[22px]"),
  desktop: cn(DARK, "rounded-[22px]"),
};

const SCREENS: Record<Device, string> = {
  phone: "rounded-b-[40px]",
  tablet: "rounded-2xl",
  laptop: "rounded-md",
  desktop: "rounded-[5px]",
};

// The phone's time and camera, above the app.
function StatusBar({ rim }: Readonly<{ rim: number }>) {
  const language = useTranslation().i18n.language;
  const time = new Intl.DateTimeFormat(language, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(2026, 0, 1, 9, 41));
  return (
    <div
      aria-hidden
      className="absolute flex h-[46px] items-center rounded-t-[40px] bg-card pl-9"
      style={{ left: rim, right: rim, top: rim }}
    >
      <span className="text-[15px] font-semibold text-[#1b1d24]">{time}</span>
      <span className="absolute top-2.5 left-1/2 h-[26px] w-24 -translate-x-1/2 rounded-[20px] bg-[#1b1d24]" />
    </div>
  );
}

// The camera dot, the laptop's base and the desktop's stand.
function Extras({ device }: Readonly<{ device: Device }>) {
  if (device === "phone") return null;
  if (device === "tablet")
    return (
      <span
        aria-hidden
        className="absolute top-1/2 left-2.5 size-2 -translate-y-1/2 rounded-full bg-[#4a4e5c]"
      />
    );
  return (
    <>
      <span
        aria-hidden
        className="absolute top-[7px] left-1/2 size-[7px] -translate-x-1/2 rounded-full bg-[#4a4e5c]"
      />
      {device === "laptop" ? <Base /> : <Stand />}
    </>
  );
}

function Base() {
  return (
    <span
      aria-hidden
      className="absolute top-full -right-[84px] -left-[84px] h-6 rounded-t-[3px] rounded-b-[22px] bg-gradient-to-b from-[#d9dce3] to-[#b4b9c5]"
    >
      <span className="absolute top-0 left-1/2 h-[9px] w-[180px] -translate-x-1/2 rounded-b-[9px] bg-[#a3a9b7]" />
    </span>
  );
}

function Stand() {
  return (
    <span
      aria-hidden
      className="absolute top-full left-1/2 h-[76px] w-[210px] -translate-x-1/2 bg-gradient-to-b from-[#b4b9c5] to-[#d0d4dc]"
    >
      <span className="absolute -right-24 -bottom-3 -left-24 h-[13px] rounded-t-[9px] rounded-b-[3px] bg-[#bfc4cf]" />
    </span>
  );
}
