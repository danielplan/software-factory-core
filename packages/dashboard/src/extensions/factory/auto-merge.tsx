// Merge by itself, as a pill at the head of Review (board-column.tsx) and on
// the "Everything proven?" step of How it builds: the team's choice of what
// happens when a card passes its checks, the builder's setting of the same
// name in Settings (merge-switch.ts, decision 0022). On, the builder merges a
// card's pull request when everything is proven and its checks pass on the
// newest main; off, the pull request waits here for Merge (decision 0070). It
// changes what happens to cards that pass from now on; the ones already
// waiting here stay for Merge. The words say the state, so it reads without
// the colour, and wrap rather than be cut in a narrow column.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { useFactoryState } from "@/api/live";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { mergeLine, mergeSwitch, mergeSwitchSaved } from "./merge-switch";

export function MergeLine({ cards }: Readonly<{ cards: number }>) {
  const t = useTranslation().t;
  const merging = mergeSwitch(useFactoryState().state);
  if (!merging) return null;
  return (
    <p className="-mt-1 px-3.5 pb-2.5 text-xs text-muted-foreground">
      {t(`factory.autoMerge.${mergeLine(merging.on, cards)}`)}
    </p>
  );
}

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
    <>
      <label
        className={cn(
          "inline-flex min-h-[30px] w-fit max-w-full items-center gap-2 justify-self-start rounded-2xl border py-1 pr-1.5 pl-3 text-xs font-medium transition-colors",
          merging.on
            ? "border-success/40 bg-success/10 text-solved-foreground"
            : "border-border bg-card text-muted-foreground",
        )}
      >
        {merging.on ? t("factory.autoMerge.on") : t("factory.autoMerge.off")}
        <Switch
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
