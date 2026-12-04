// A running prototype on the board, at its screen's size (screen-kind.ts: a
// computer's 1280 × 800 shrunk to fit its card, or a phone's 390 × 844 in a
// phone's frame), so the app shows its real layout and can be used there.
// Bigger opens it over the board at full size.

import { LoaderCircle, Maximize2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";

import { frameClass, type ScreenFrame, useScreenFrame } from "./screen-kind";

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
        <iframe
          title={title}
          src={url}
          className={cn(
            "rounded-lg border-0",
            frame.phone ? "justify-self-center" : "size-full",
          )}
          style={frame.phone ? { ...frame.page, maxHeight: "80dvh" } : {}}
        />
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
