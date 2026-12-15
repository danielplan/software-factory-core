// The foot of a stuck card, one row pinned to its bottom: the main button on
// the left ("Send and let it try again"), small icon buttons on the right
// (Ask Sprocket, Take it back, Close card), each named by its tooltip. Take
// it back is there when its branch is open by hand in a copy with nothing
// uncommitted (that copy lets go of it, and the card goes to To do). Close
// card asks "already done" or "not needed" in the same row. Both leave the
// list at once.

import { Check, CircleX, Undo2, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Stuck } from "@/lib/stuck-view";

// A small icon button whose name is its tooltip (and its label).
export function IconAction({
  label,
  onClick,
  children,
}: Readonly<{ label: string; onClick: () => void; children: ReactNode }>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon-xs"
          aria-label={label}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function StuckFoot({
  one,
  lead,
  ask,
  onDone,
}: Readonly<{
  one: Stuck;
  // The main button, on the left.
  lead: ReactNode;
  // Ask Sprocket, the first of the icon buttons.
  ask: ReactNode;
  onDone: () => void;
}>) {
  const t = useTranslation().t;
  const [closing, setClosing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const send = (path: string, body: object) => {
    setProblem(null);
    return post(path, { number: one.number, ...body }).then(
      () => {
        post("/api/work/refresh").catch(() => undefined);
        onDone();
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="mt-auto grid gap-1.5 pt-1.5">
      {closing ? (
        <CloseChoice
          send={send}
          cancel={() => {
            setClosing(false);
          }}
        />
      ) : (
        <div className="flex items-center gap-1.5">
          {lead}
          <span className="ml-auto flex items-center gap-1.5">
            {ask}
            {one.heldIn?.clean && (
              <IconAction
                label={t("builder.stuck.takeBack")}
                onClick={() => {
                  void send("/api/work/take-back", {});
                }}
              >
                <Undo2 aria-hidden />
              </IconAction>
            )}
            <IconAction
              label={t("builder.stuck.close")}
              onClick={() => {
                setClosing(true);
              }}
            >
              <CircleX aria-hidden />
            </IconAction>
          </span>
        </div>
      )}
      {problem && <p className="text-xs text-destructive">{problem}</p>}
    </div>
  );
}

// Why the card is closed: it was done already, or it is not needed.
function CloseChoice({
  send,
  cancel,
}: Readonly<{
  send: (path: string, body: object) => unknown;
  cancel: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        size="pill-sm"
        variant="outline"
        onClick={() => send("/api/work/close", { why: "done" })}
      >
        <Check aria-hidden className="size-3.5" />
        {t("builder.stuck.alreadyDone")}
      </Button>
      <Button
        size="pill-sm"
        variant="outline"
        onClick={() => send("/api/work/close", { why: "not-needed" })}
      >
        <CircleX aria-hidden className="size-3.5" />
        {t("builder.stuck.notNeeded")}
      </Button>
      <Button size="pill-sm" variant="ghost" onClick={cancel}>
        <X aria-hidden className="size-3.5" />
        {t("builder.stuck.cancel")}
      </Button>
    </div>
  );
}
