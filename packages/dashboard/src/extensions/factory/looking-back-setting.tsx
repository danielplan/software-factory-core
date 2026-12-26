// Settings › Advanced, Looking back: what it does, and the one switch.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { readAgain, useRead } from "@/api/query";
import { lookingBackSchema } from "@/api/schemas/looking-back";
import { Topic } from "@/components/settings-card";
import { Switch } from "@/components/ui/switch";

export function LookingBackSetting() {
  const t = useTranslation().t;
  const { data } = useRead("/api/kobble/looking-back", lookingBackSchema);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const flip = (on: boolean) => {
    setBusy(true);
    setProblem(null);
    post("/api/kobble/looking-back/send-to-kobble", { on })
      .then(() => readAgain("looking-back"))
      .catch((error: unknown) => {
        setProblem(messageOf(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };
  return (
    <Topic title={t("lookingBack.title")} about={t("lookingBack.about")}>
      <div className="flex items-start gap-3">
        <Switch
          id="send-to-kobble"
          className="mt-0.5"
          checked={data?.sendToKobble ?? false}
          disabled={busy || !data}
          onCheckedChange={flip}
        />
        <label htmlFor="send-to-kobble" className="grid gap-0.5">
          <span className="text-[13px] font-medium">
            {t("lookingBack.send")}
          </span>
          <span className="text-[13px] text-muted-foreground">
            {t("lookingBack.sendAbout")}
          </span>
        </label>
      </div>
      {problem && (
        <p role="alert" className="text-[13px] text-destructive">
          {problem}
        </p>
      )}
    </Topic>
  );
}
