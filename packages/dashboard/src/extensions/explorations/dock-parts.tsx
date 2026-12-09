// Parts of an exploration in Sprocket's window (dock.tsx): the line it
// shows in the bar, and the estimate with Hand off under the plan.

import { Send, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { KOBOLDS } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import { handOffMissing } from "./hand-off-needs";
import { HandingOff } from "./handing-off";
import { spanWords } from "./later-row";
import { useHandOffWords } from "./unfinished-hand-off";

// Sprocket and Doodle side by side: Doodle joined Sprocket's window.
export function Faces({ size = 30 }: Readonly<{ size?: number }>) {
  const explorer = KOBOLDS.find((kobold) => kobold.id === "explorer");
  return (
    <span className="flex flex-none items-center pl-1">
      <KoboldHead size={size} />
      <span className="-ml-2 motion-safe:animate-rise">
        <KoboldHead
          size={size}
          hat={explorer?.hat}
          color={explorer?.color ?? "#e9a23b"}
        />
      </span>
    </span>
  );
}

export const isOpen = (status: string) =>
  ["waiting", "exploring"].includes(status);

// The estimate and Hand off, with what is still missing said beside it.
export function HandOffRow({
  page,
  press,
  pending,
}: Readonly<{
  page: ExplorationPage;
  press: (path: string, body: object) => void;
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const { card, board } = page;
  const missing = handOffMissing(board.things, page.unmade, page.card);
  const busy = pending === "hand-off" || page.handingOff !== null;
  const words = useHandOffWords(page.exploration, "");
  return (
    <div className="grid flex-none gap-2 border-t border-line-soft bg-card px-4 py-3">
      {missing && !busy && (
        <span className="text-xs leading-snug text-muted-foreground">
          {t(`explore.handOffMissing.${missing}`)}
        </span>
      )}
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 text-[12.5px] text-muted-foreground">
          {card?.estimate
            ? t("explore.card.estimate", { span: spanWords(card.estimate, t) })
            : t("explore.card.noEstimate")}
        </span>
        <Button
          size="pill-sm"
          busy={busy}
          disabled={missing !== null || pending !== null || busy}
          onClick={() => {
            press("hand-off", {});
          }}
        >
          <Send aria-hidden />
          {busy ? t("explore.handingOff") : words}
        </Button>
      </div>
      {page.handingOff && <HandingOff handing={page.handingOff} />}
    </div>
  );
}

// In the bar: how far the plan is; a click anywhere on it opens the
// window. Handed off, where the card is, and done.
export function BarLine({
  page,
  onOpen,
  onDone,
}: Readonly<{
  page: ExplorationPage;
  onOpen: () => void;
  onDone: () => void;
}>) {
  const t = useTranslation().t;
  const { exploration, talk } = page;
  const open = isOpen(exploration.status);
  const ready =
    handOffMissing(page.board.things, page.unmade, page.card) === null;
  let line = t("explore.dock.waiting");
  if (!open && exploration.work)
    line = t("explore.dock.handed", { number: exploration.work });
  else if (exploration.status === "later") line = t("explore.dock.later");
  else if (talk.writing !== null) line = t("explore.dock.thinking");
  else if (ready) line = t("explore.dock.ready");
  const words = (
    <>
      <Faces size={32} />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-[13px] font-semibold">
          {exploration.title}
        </span>
        <span
          className={cn(
            "truncate text-xs text-muted-foreground",
            talk.writing !== null && "motion-safe:animate-pulse",
          )}
        >
          {line}
        </span>
      </span>
    </>
  );
  if (open)
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full w-full flex-none cursor-pointer items-center gap-2 pr-2.5 pl-2 text-left"
      >
        {words}
      </button>
    );
  return (
    <div className="flex h-full w-full flex-none items-center gap-2 pr-2.5 pl-2">
      {words}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("explore.dock.done")}
        onClick={onDone}
      >
        <X aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
