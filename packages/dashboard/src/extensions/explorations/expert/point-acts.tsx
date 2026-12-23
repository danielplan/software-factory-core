// What the team can do with an open point (expert-said.tsx): Do it (the
// Expert makes the change itself; only when the point has a change, else it
// is a remark), Leave it (with why, optional: it may become a house rule)
// and Why? (the Expert answers in the chat).

import { CircleHelp, Play, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

import type { Point } from "./expert-face";

export function Acts({ id, point }: Readonly<{ id: string; point: Point }>) {
  const t = useTranslation().t;
  const [keeping, setKeeping] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const act = (what: "do" | "keep" | "why", more: object = {}) =>
    post(`/api/kobble/explorations/expert/${what}`, {
      id,
      point: point.id,
      ...more,
    }).then(
      () => {
        setProblem(null);
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {point.change && (
          <Button
            size="xs"
            onClick={() => {
              void act("do");
            }}
          >
            <Play aria-hidden />
            {t("expert.doIt")}
          </Button>
        )}
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            setKeeping((now) => !now);
          }}
        >
          <X aria-hidden />
          {t("expert.leave")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            void act("why");
          }}
        >
          <CircleHelp aria-hidden />
          {t("expert.why")}
        </Button>
      </div>
      {keeping && (
        <form
          className="flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            void act("keep", reason.trim() ? { reason: reason.trim() } : {});
          }}
        >
          <input
            aria-label={t("expert.whyKeep")}
            placeholder={t("expert.whyKeep")}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
            }}
            className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2 py-1 text-[12.5px]"
          />
          <Button size="xs" type="submit">
            <X aria-hidden />
            {t("expert.leave")}
          </Button>
        </form>
      )}
      {problem && <p className="text-[12px] text-destructive">{problem}</p>}
    </div>
  );
}
