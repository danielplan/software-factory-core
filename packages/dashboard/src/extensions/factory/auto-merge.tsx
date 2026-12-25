// Auto-merge, quiet at the head of Review (board-column.tsx) and on the "Can
// it be merged?" step of How it builds: the team's choice of what happens when
// a card passes its checks, the builder's setting of the same name in Settings
// (merge-switch.ts, decision 0022). On, the builder merges a card's pull
// request when everything is proven and its checks pass on the newest main;
// off, the pull request waits here for Merge (decision 0070). It changes what
// happens to cards that pass from now on; the ones already waiting here stay
// for Merge.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { useStateRead } from "@/api/live";
import { Switch } from "@/components/ui/switch";

import { mergeSwitch, mergeSwitchSaved } from "./merge-switch";

export function AutoMerge() {
  const t = useTranslation().t;
  const state = useStateRead();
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
    <>
      <label className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground">
        {t("factory.autoMerge.name")}
        <Switch
          size="sm"
          checked={merging.on}
          onCheckedChange={choose}
          className="data-[state=checked]:bg-success"
        />
      </label>
      {problem && (
        <p role="alert" className="basis-full text-xs text-destructive">
          {problem}
        </p>
      )}
    </>
  );
}
