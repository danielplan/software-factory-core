// The Expert, on or off, under the chat next to the microphone. On, it
// jumps in by itself when something matters; off, it only answers when
// someone writes @Expert.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function ExpertSwitch({ on }: Readonly<{ on: boolean }>) {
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
    <span
      className="flex items-center gap-1.5"
      title={
        problem ??
        (shown ? t("explore.expert.switch.on") : t("explore.expert.switch.off"))
      }
    >
      <Switch
        id="expert-switch"
        size="sm"
        checked={shown}
        onCheckedChange={change}
      />
      <Label
        htmlFor="expert-switch"
        className="text-[12px] font-normal text-muted-foreground"
      >
        {t("explore.expert.switch.label")}
      </Label>
    </span>
  );
}
