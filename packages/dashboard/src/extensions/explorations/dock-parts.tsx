// Parts of an exploration in Sprocket's window (dock.tsx): the line it
// shows in the bar, and the estimate with Hand off under the plan.

import { ArrowUp, Maximize2, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, post } from "@/api/client";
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

// In the bar: still planned, a box to answer Doodle in (how far the plan
// is as its placeholder) and back into the window; handed off, where the
// card is, and done.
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
  let line = t("explore.dock.answer");
  if (!open && exploration.work)
    line = t("explore.dock.handed", { number: exploration.work });
  else if (exploration.status === "later") line = t("explore.dock.later");
  else if (talk.writing !== null) line = t("explore.dock.thinking");
  else if (ready) line = t("explore.dock.ready");
  return (
    <div className="flex h-full w-full flex-none items-center gap-2 pr-2.5 pl-2">
      <Faces size={32} />
      {open ? (
        <Answer
          id={exploration.id}
          title={exploration.title}
          placeholder={line}
          working={talk.writing !== null}
          onOpen={onOpen}
        />
      ) : (
        <>
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-[13px] font-semibold">
              {exploration.title}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {line}
            </span>
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("explore.dock.done")}
            onClick={onDone}
          >
            <X aria-hidden className="size-4" />
          </Button>
        </>
      )}
    </div>
  );
}

// ⌘J (Ctrl+J) puts the cursor in the bar's box, as in Sprocket's own bar.
function useFocusKey() {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "j") {
        event.preventDefault();
        box.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);
  return box;
}

// The bar of a change still being planned: the title to open the window,
// and a box to answer Doodle in right away, as Sprocket's own bar is. What
// is typed goes to Doodle and the window opens on its answer.
function Answer({
  id,
  title,
  placeholder,
  working,
  onOpen,
}: Readonly<{
  id: string;
  title: string;
  placeholder: string;
  working: boolean;
  onOpen: () => void;
}>) {
  const t = useTranslation().t;
  const [text, setText] = useState("");
  const box = useFocusKey();
  const send = () => {
    const said = text.trim();
    if (!said) return;
    setText("");
    onOpen();
    void post("/api/kobble/explorations/say", { id, text: said }).catch(
      () => undefined,
    );
  };
  return (
    <>
      <span className="grid min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpen}
          className="truncate text-left text-[13px] font-semibold hover:underline"
        >
          {title}
        </button>
        <textarea
          ref={box}
          rows={1}
          value={text}
          placeholder={placeholder}
          aria-label={t("explore.dock.answer")}
          onChange={(event) => {
            setText(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          className={cn(
            "h-5 min-w-0 resize-none bg-transparent text-[13px] leading-5 outline-none placeholder:text-muted-foreground",
            working && "placeholder:motion-safe:animate-pulse",
          )}
        />
      </span>
      {text.trim() === "" ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("explore.dock.open")}
          title={t("explore.dock.open")}
          onClick={onOpen}
        >
          <Maximize2 aria-hidden className="size-4" />
        </Button>
      ) : (
        <Button
          size="icon-sm"
          className="rounded-full"
          aria-label={t("explore.dock.answer")}
          onClick={send}
        >
          <ArrowUp aria-hidden className="size-4" />
        </Button>
      )}
    </>
  );
}
