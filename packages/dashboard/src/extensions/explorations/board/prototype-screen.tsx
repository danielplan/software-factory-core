// A running prototype on the board, at its screen's size (screen-kind.ts: a
// computer's 1280 × 800 shrunk to fit its card, or a phone's 390 × 844 in a
// phone's frame), so the app shows its real layout and can be used there.
// Bigger opens it over the board at full size: a computer's page over the
// whole window; a phone app at its own size in its phone's frame, made
// smaller as a whole when the window is not tall enough, so the app keeps
// its layout (never a shorter phone, which hid what is at the bottom).

import { LoaderCircle, Maximize2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";

import {
  BEZEL,
  frameClass,
  type ScreenFrame,
  useScreenFrame,
} from "./screen-kind";

export function LiveScreen({
  url,
  title,
  making = false,
}: Readonly<{ url: string; title: string; making?: boolean }>) {
  const t = useTranslation().t;
  const frame = useScreenFrame();
  return (
    <Dialog>
      <div
        className={cn(
          "nodrag nowheel group relative overflow-hidden",
          frameClass(frame),
          !frame.phone && "shadow-[0_0_0_1px_var(--line-soft)]",
          // Still being made: usable, with a ring and a note that it changes.
          making && "shadow-[0_0_0_2px_var(--blue)]",
        )}
        style={frame.shown}
      >
        <iframe
          title={t("explore.board.running", { title })}
          src={url}
          className="origin-top-left border-0 bg-card"
          style={{
            ...frame.page,
            transform: `scale(${String(frame.scale)})`,
          }}
        />
        <DialogTrigger asChild>
          <button
            type="button"
            className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-xs font-medium shadow-card transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:opacity-0"
          >
            <Maximize2 aria-hidden className="size-3" /> {t("explore.bigger")}
          </button>
        </DialogTrigger>
        {making && <StillMade />}
      </div>
      <DialogContent className={bigger(frame)}>
        <DialogTitle className="flex items-center gap-3 pr-8 text-[13px]">
          {title}
          {making && (
            <span className="text-xs font-normal text-blue">
              {t("explore.board.stillMade")}
            </span>
          )}
        </DialogTitle>
        {frame.phone ? (
          <BiggerPhone url={url} title={title} frame={frame} />
        ) : (
          <iframe
            title={title}
            src={url}
            className="size-full rounded-lg border-0"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// Bigger: the whole window for a computer's page, a phone's size for a
// phone app.
function bigger(frame: ScreenFrame): string {
  return frame.phone
    ? "w-auto max-w-[94vw] grid-rows-[auto_auto] gap-2 p-3 sm:max-w-[94vw]"
    : "h-[90dvh] w-[94vw] max-w-[94vw] grid-rows-[auto_1fr] gap-2 p-3 sm:max-w-[94vw]";
}

// The window's height, and again when it changes.
function useWindowHeight(): number {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("resize", changed);
      return () => {
        window.removeEventListener("resize", changed);
      };
    },
    () => window.innerHeight,
  );
}

// What Bigger's box takes besides the phone: its title, padding and gap.
const AROUND = 64;

// A phone app at its own size in its phone's frame, smaller as a whole
// when the window is not tall enough (at most 92% of it).
function BiggerPhone({
  url,
  title,
  frame,
}: Readonly<{ url: string; title: string; frame: ScreenFrame }>) {
  const { width, height } = frame.page;
  const room = useWindowHeight() * 0.92 - AROUND - 2 * BEZEL;
  const scale = Math.min(1, room / height);
  return (
    <div
      className={cn("overflow-hidden", frameClass(frame))}
      style={{
        width: width * scale + 2 * BEZEL,
        height: height * scale + 2 * BEZEL,
      }}
    >
      <iframe
        title={title}
        src={url}
        className="origin-top-left border-0 bg-card"
        style={{ width, height, transform: `scale(${String(scale)})` }}
      />
    </div>
  );
}

// On a prototype Tinker is changing: a small note in its corner, which lets
// the clicks through to the app.
function StillMade() {
  const t = useTranslation().t;
  return (
    <span className="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-full bg-card/95 px-2 py-0.5 text-[11px] font-medium text-blue shadow-card">
      <LoaderCircle aria-hidden className="size-3 flex-none animate-spin" />
      {t("explore.board.stillMade")}
    </span>
  );
}
