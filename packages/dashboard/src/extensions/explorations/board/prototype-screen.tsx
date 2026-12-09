// A running prototype on the board, at its screen's size (screen-kind.ts: a
// computer's 1280 × 800 shrunk to fit its card, or a phone's 390 × 844 in a
// phone's frame), so the app shows its real layout and can be used there.
// Bigger opens it in the prototype panel over the board (prototype-stage.tsx),
// the chat staying beside it: a computer's page fills the panel, zoomed in a
// little (pageZoom); a phone app
// is at its own size in its phone's frame, made smaller as a whole when the
// panel is not tall enough, so the app keeps its layout (never a shorter
// phone, which hid what is at the bottom).

import { LoaderCircle, Maximize2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { PrototypePanel, useStageHeight } from "./prototype-stage";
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
        <PrototypePanel
          title={title}
          onClose={close}
          note={
            making && (
              <span className="text-xs text-blue">
                {t("explore.board.stillMade")}
              </span>
            )
          }
        >
          {frame.phone ? (
            <BiggerPhone url={url} title={title} frame={frame} />
          ) : (
            <BiggerPage url={url} title={title} />
          )}
        </PrototypePanel>
      )}
    </>
  );
}

// How much bigger a computer's page shows in the panel, so it is not tiny
// on a wide screen; less when the panel is narrow, so the page still lays
// out at least this wide (never smaller than its own size).
const PAGE_ZOOM = 1.25;
const NARROWEST_PAGE = 1024;

function pageZoom(panelWidth: number): number {
  return Math.max(1, Math.min(PAGE_ZOOM, panelWidth / NARROWEST_PAGE));
}

// A computer's page filling the panel, zoomed in a little.
function BiggerPage({ url, title }: Readonly<{ url: string; title: string }>) {
  const [width, setWidth] = useState(0);
  const measured = useCallback((box: HTMLDivElement | null) => {
    if (!box) return;
    const watch = new ResizeObserver(() => {
      setWidth(box.clientWidth);
    });
    watch.observe(box);
    setWidth(box.clientWidth);
    return () => {
      watch.disconnect();
    };
  }, []);
  const zoom = pageZoom(width);
  const share = `${String(100 / zoom)}%`;
  return (
    <div
      ref={measured}
      className="size-full overflow-hidden rounded-lg shadow-[0_0_0_1px_var(--line-soft)]"
    >
      <iframe
        title={title}
        src={url}
        className="origin-top-left border-0 bg-card"
        style={{
          width: share,
          height: share,
          transform: `scale(${String(zoom)})`,
        }}
      />
    </div>
  );
}

// What the panel takes besides the phone: its title, padding and gap, and
// the panel's own inset on the board.
const AROUND = 80;

// A phone app at its own size in its phone's frame, smaller as a whole
// when the panel is not tall enough.
function BiggerPhone({
  url,
  title,
  frame,
}: Readonly<{ url: string; title: string; frame: ScreenFrame }>) {
  const { width, height } = frame.page;
  const room = useStageHeight() - AROUND - 2 * BEZEL;
  const scale = Math.max(0.3, Math.min(1, room / height));
  return (
    <div
      className={cn("flex-none overflow-hidden", frameClass(frame))}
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
