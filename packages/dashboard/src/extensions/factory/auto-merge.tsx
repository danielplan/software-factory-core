// Merge by itself, in the settings menu at the head of Review (review-settings.tsx) and on the
// "Everything proven?" step of How it builds: the team's choice of what happens
// when a card passes its checks, the builder's setting of the same name in
// Settings (merge-switch.ts, decision 0022). On, the builder merges a card's
// pull request when everything is proven and its checks pass on the newest
// main; off, the pull request waits here for
// Merge (decision 0070). It changes what happens to cards that pass from now
// on; the ones already waiting here stay for Merge or Merge all.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { useFactoryState } from "@/api/live";
import { Switch } from "@/components/ui/switch";

import { mergeSwitch, mergeSwitchSaved } from "./merge-switch";

export function AutoMerge() {
  const t = useTranslation().t;
  const { state } = useFactoryState();
  const [problem, setProblem] = useState<string | null>(null);
  const merging = mergeSwitch(state);
  if (!merging) return null;
  const choose = (on: boolean) => {
    setProblem(null);
    post("/api/settings", mergeSwitchSaved(on)).catch((error: unknown) => {
      setProblem(messageOf(error));
    });
  };
  return (
    <div className="grid gap-1">
      <label className="flex items-center gap-2 text-[13px]">
        <Switch checked={merging.on} onCheckedChange={choose} />
        {merging.on ? t("factory.autoMerge.on") : t("factory.autoMerge.off")}
      </label>
      {problem && <p className="text-xs text-muted-foreground">{problem}</p>}
    </div>
  );
}
