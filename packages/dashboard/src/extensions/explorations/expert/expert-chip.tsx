// The Expert in the box to type in: only its face, a quiet round button
// that switches it on (in colour) or off (grey); a tooltip says what it
// does now. On, it speaks up by itself when something matters; off, it only
// answers when someone writes @Expert.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { EXPERT } from "./expert-face";

export function ExpertChip({ on }: Readonly<{ on: boolean }>) {
  const t = useTranslation().t;
  // What was just switched, until the page says so itself.
  const [asked, setAsked] = useState<boolean | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const shown = asked ?? on;
  const change = (next: boolean) => {
    setAsked(next);
    post("/api/kobble/explorations/expert/jumps-in", { on: next }).then(
      () => {
        setProblem(null);
        setAsked(null);
      },
      (error: unknown) => {
        setAsked(null);
        setProblem(messageOf(error));
      },
    );
  };
  const about =
    problem ??
    (shown ? t("explore.expert.switch.on") : t("explore.expert.switch.off"));
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={t("explore.expert.switch.label")}
          aria-pressed={shown}
          className="rounded-full"
          onClick={() => {
            change(!shown);
          }}
        >
          <KoboldHead
            size={20}
            hat={EXPERT.hat}
            color={EXPERT.color}
            className={shown ? undefined : "opacity-40 grayscale"}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{about}</TooltipContent>
    </Tooltip>
  );
}
