// A switch in the box to type in: on, what is typed goes to the Expert and
// not to Doodle, until it is switched off. It is the Expert's own face, lit
// when on, so it reads as "talking to them".

import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { EXPERT } from "./expert-face";

export function TalkToExpert({
  on,
  onChange,
}: Readonly<{ on: boolean; onChange: (on: boolean) => void }>) {
  const t = useTranslation().t;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-pressed={on}
          onClick={() => {
            onChange(!on);
          }}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors",
            on
              ? "bg-wash text-wash-foreground"
              : "text-muted-foreground hover:bg-surface-2",
          )}
        >
          <KoboldHead
            size={18}
            hat={EXPERT.hat}
            color={EXPERT.color}
            className={on ? undefined : "opacity-60"}
          />
          {t("explore.talk.toExpert")}
        </button>
      </TooltipTrigger>
      <TooltipContent>{t("explore.talk.toExpertAbout")}</TooltipContent>
    </Tooltip>
  );
}
