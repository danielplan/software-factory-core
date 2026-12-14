// A running prototype on the board, at its screen's size (screen-kind.ts: a
// computer's 1280 × 800 shrunk to fit its card, or a phone's 390 × 844 in a
// phone's frame), so the app shows its real layout and can be used there.
// Bigger opens it in the prototype panel over the board (prototype-stage.tsx),
// the chat staying beside it, on a device's size to switch between and never
// zoomed in (prototype-bigger.tsx).

import { LoaderCircle, Maximize2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { BiggerPanel } from "./prototype-bigger";
import { frameClass, useScreenFrame } from "./screen-kind";

export function LiveScreen({
  url,
  title,
  making = false,
}: Readonly<{ url: string; title: string; making?: boolean }>) {
  const t = useTranslation().t;
  const frame = useScreenFrame();
  const [big, setBig] = useState(false);
  const close = useCallback(() => {
    setBig(false);
  }, []);
  return (
    <>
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
        <button
          type="button"
          onClick={() => {
            setBig(true);
          }}
          className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-xs font-medium shadow-card transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:opacity-0"
        >
          <Maximize2 aria-hidden className="size-3" /> {t("explore.bigger")}
        </button>
        {making && <StillMade />}
      </div>
      {big && (
        <BiggerPanel
          url={url}
          title={title}
          kind={frame.phone ? "phone" : "desktop"}
          onClose={close}
          note={
            making && (
              <span className="text-xs text-blue">
                {t("explore.board.stillMade")}
              </span>
            )
          }
        />
      )}
    </>
  );
}

// On a prototype Doodle is changing: a small note in its corner, which lets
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
