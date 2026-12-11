// A stuck card's other ways on, beside the hint: Take it back, when its
// branch is open by hand in a copy with nothing uncommitted (that copy lets
// go of it, and the card goes to To do), and Close card, with a short
// choice: done already, or not needed. Both leave the list at once.

import { Check, CircleX, Undo2, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import type { Stuck } from "@/lib/stuck-view";

export function StuckWaysOn({
  one,
  onDone,
}: Readonly<{ one: Stuck; onDone: () => void }>) {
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
    <>
      {closing ? (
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
          <Button
            size="pill-sm"
            variant="ghost"
            onClick={() => {
              setClosing(false);
            }}
          >
            <X aria-hidden className="size-3.5" />
            {t("builder.stuck.cancel")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {one.heldIn?.clean && (
            <Button
              size="pill-sm"
              variant="outline"
              onClick={() => send("/api/work/take-back", {})}
            >
              <Undo2 aria-hidden className="size-3.5" />
              {t("builder.stuck.takeBack")}
            </Button>
          )}
          <Button
            size="pill-sm"
            variant="outline"
            onClick={() => {
              setClosing(true);
            }}
          >
            <CircleX aria-hidden className="size-3.5" />
            {t("builder.stuck.close")}
          </Button>
        </div>
      )}
      {problem && <p className="text-xs text-destructive">{problem}</p>}
    </>
  );
}
