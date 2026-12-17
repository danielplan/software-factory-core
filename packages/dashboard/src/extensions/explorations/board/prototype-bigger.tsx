// Bigger: a prototype over the board as it looks on a real device, never
// zoomed in. The page is laid out at the width of the size picked in the
// panel's header (Phone 390, Tablet 768, Laptop 1280, Desktop 1440), so its
// own breakpoints apply, and is only shrunk to fit the panel. A computer's
// product sits in a plain browser window and offers all four sizes, starting
// on a laptop; a phone product sits in a phone's (or tablet's) frame,
// starting on a phone. The State row is on top of it, so another state is one
// click away without closing it; while the prototype starts again for a
// state, the panel stays open and shows the starting card until it is back.

import { Laptop, Monitor, Smartphone, Tablet } from "lucide-react";
import { type ReactNode, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import {
  BROWSER_BAR,
  browserFit,
  DEVICE_HEIGHT,
  deviceFit,
  firstSize,
  type Room,
  SIZE_WIDTH,
  type Size,
  sizesFor,
} from "./bigger-sizes";
import { ScreenActions } from "./prototype-actions";
import { PrototypePanel } from "./prototype-stage";
import { Segment } from "./prototype-switches";
import { BEZEL, FRAMES, frameClass, type ScreenKind } from "./screen-kind";
import { useFrameKey } from "./switch-reload";

const ICONS = {
  phone: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  desktop: Monitor,
};

export function BiggerPanel({
  url,
  title,
  kind,
  row,
  starting,
  making,
  startOver,
  onClose,
}: Readonly<{
  // The page to show; none while the prototype is not running.
  url: string | null;
  title: string;
  kind: ScreenKind;
  // The State row.
  row: ReactNode;
  // What shows in place of the page while it is not running.
  starting: ReactNode;
  // Doodle is still changing it.
  making: boolean;
  startOver: (() => unknown) | null;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  const [size, setSize] = useState<Size>(firstSize(kind));
  return (
    <PrototypePanel
      title={title}
      note={
        making && (
          <span className="text-xs text-blue">
            {t("explore.board.stillMade")}
          </span>
        )
      }
      onClose={onClose}
      tools={
        <>
          <SizeSwitch sizes={sizesFor(kind)} size={size} onPick={setSize} />
          {url && (
            <ScreenActions url={url} tone="header" onStartOver={startOver} />
          )}
        </>
      }
    >
      <div className="flex size-full min-h-0 flex-col gap-2">
        {row}
        <div className="relative grid min-h-0 flex-1 place-items-center">
          {url ? (
            <Measured>
              {(room) =>
                kind === "phone" ? (
                  <DeviceFrame
                    url={url}
                    title={title}
                    size={size}
                    room={room}
                  />
                ) : (
                  <BrowserWindow
                    url={url}
                    title={title}
                    size={size}
                    room={room}
                  />
                )
              }
            </Measured>
          ) : (
            starting
          )}
        </div>
      </div>
    </PrototypePanel>
  );
}

// The sizes to switch between: a device's icon and its width.
function SizeSwitch({
  sizes,
  size,
  onPick,
}: Readonly<{ sizes: Size[]; size: Size; onPick: (size: Size) => void }>) {
  const t = useTranslation().t;
  return (
    <div
      role="group"
      aria-label={t("explore.sizes.label")}
      className="flex gap-0.5 rounded-[9px] bg-[#f3f4f7] p-0.5"
    >
      {sizes.map((one) => {
        const Icon = ICONS[one];
        const name = t(`explore.sizes.${one}`);
        return (
          <Segment
            key={one}
            on={one === size}
            title={`${name} · ${String(SIZE_WIDTH[one])}`}
            onPick={() => {
              onPick(one);
            }}
          >
            <Icon aria-hidden className="size-3.5" />
            <span className="sr-only">{name}</span>
            <span aria-hidden className="hidden tabular-nums md:inline">
              {SIZE_WIDTH[one]}
            </span>
          </Segment>
        );
      })}
    </div>
  );
}

// The panel's room for the device, measured and again when it changes.
function Measured({
  children,
}: Readonly<{ children: (room: Room) => ReactNode }>) {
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
    <div
      ref={measured}
      className="flex size-full items-start justify-center overflow-hidden"
    >
      {children(room)}
    </div>
  );
}

type Shown = Readonly<{
  url: string;
  title: string;
  size: Size;
  room: Room;
}>;

// A page in a plain browser window: a thin top bar, the page below it.
function BrowserWindow({ url, title, size, room }: Shown) {
  const reload = useFrameKey();
  const fit = browserFit(SIZE_WIDTH[size], room);
  if (fit.scale === 0) return null;
  return (
    <div
      className="flex-none overflow-hidden rounded-lg bg-card shadow-[0_0_0_1px_var(--line-soft)]"
      style={fit.shown}
    >
      <div
        aria-hidden
        className="flex items-center gap-1.5 bg-[#f3f4f7] px-3"
        style={{ height: BROWSER_BAR }}
      >
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="size-2 rounded-full bg-[#d5d8e0]" />
        ))}
      </div>
      <div
        className="overflow-hidden"
        style={{ height: fit.shown.height - BROWSER_BAR }}
      >
        <iframe
          key={reload}
          title={title}
          src={url}
          className="origin-top-left border-0 bg-card"
          style={{ ...fit.page, transform: `scale(${String(fit.scale)})` }}
        />
      </div>
    </div>
  );
}

// A phone app at a phone's (or tablet's) own size in its dark frame, smaller
// as a whole when the panel is not big enough, so the app keeps its layout
// (never a shorter phone, which hid what is at the bottom).
function DeviceFrame({ url, title, size, room }: Shown) {
  const reload = useFrameKey();
  const page = {
    width: SIZE_WIDTH[size],
    height: DEVICE_HEIGHT[size] ?? FRAMES.phone.page.height,
  };
  const fit = deviceFit(page, BEZEL, room);
  if (fit.scale === 0) return null;
  return (
    <div
      className={cn(
        "flex-none self-center overflow-hidden",
        frameClass(FRAMES.phone),
      )}
      style={fit.shown}
    >
      <iframe
        key={reload}
        title={title}
        src={url}
        className="origin-top-left border-0 bg-card"
        style={{ ...fit.page, transform: `scale(${String(fit.scale)})` }}
      />
    </div>
  );
}
