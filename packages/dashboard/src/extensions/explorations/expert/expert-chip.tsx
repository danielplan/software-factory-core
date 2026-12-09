// The Expert in the box to type in, beside the picture: its face, its name
// and a small switch, with no frame around them; a tooltip says what it
// does now. On, it speaks up by itself when something matters; off, it only
// answers when someone writes @Expert.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Switch } from "@/components/ui/switch";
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
        <span className="ml-1 flex h-8 items-center gap-1.5 pr-1">
          <KoboldHead
            size={18}
            hat={EXPERT.hat}
            color={EXPERT.color}
            className={shown ? undefined : "opacity-40 grayscale"}
          />
          <label
            htmlFor="expert-switch"
            className="cursor-pointer text-[12px] font-medium text-muted-foreground"
          >
            {t("explore.expert.name")}
          </label>
          <Switch
            id="expert-switch"
            size="sm"
            checked={shown}
            onCheckedChange={change}
            aria-label={t("explore.expert.switch.label")}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">{about}</TooltipContent>
    </Tooltip>
  );
}
