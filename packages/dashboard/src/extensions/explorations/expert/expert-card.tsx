// The Expert as a mini card above the box to type in: its face, its name,
// what it does now, and a switch. On, it speaks up by itself when
// something matters; off, it only answers when someone writes @Expert.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Switch } from "@/components/ui/switch";

import { EXPERT } from "./expert-face";

export function ExpertCard({ on }: Readonly<{ on: boolean }>) {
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
  return (
    <div className="mx-4 mb-2 flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2">
      <KoboldHead
        size={28}
        hat={EXPERT.hat}
        color={EXPERT.color}
        className={shown ? undefined : "opacity-50 grayscale"}
      />
      <span className="grid min-w-0 flex-1">
        <label htmlFor="expert-switch" className="text-[13px] font-semibold">
          {t("explore.expert.name")}
        </label>
        <span className="truncate text-[12px] text-muted-foreground">
          {problem ??
            (shown
              ? t("explore.expert.switch.on")
              : t("explore.expert.switch.off"))}
        </span>
      </span>
      <Switch
        id="expert-switch"
        checked={shown}
        onCheckedChange={change}
        aria-label={t("explore.expert.switch.label")}
      />
    </div>
  );
}
