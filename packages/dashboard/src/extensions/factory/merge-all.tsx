// Merge all, in the settings menu at the head of Review: every card there goes into main. One
// that clashes goes back to To do, where the builder settles the clash and
// merges it by itself; what happened is said in a line.

import { GitMerge, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";

type Result = {
  merged: number[];
  resolving: number[];
  refused: { number: number; why: string }[];
};

export function MergeAll() {
  const t = useTranslation().t;
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const mergeAll = () => {
    setBusy(true);
    setSaid(null);
    post<Result>("/api/kobble/factory/merge-all", {}).then(
      (result) => {
        setBusy(false);
        setSaid(
          t("factory.mergeAll.done", {
            merged: result.merged.length,
            resolving: result.resolving.length,
          }) +
            result.refused
              .map((one) => ` #${String(one.number)}: ${one.why}`)
              .join(""),
        );
        post("/api/work/refresh").catch(() => undefined);
      },
      (error: unknown) => {
        setBusy(false);
        setSaid(messageOf(error));
      },
    );
  };
  return (
    <div className="grid gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={mergeAll}
        className="inline-flex h-[26px] w-fit items-center gap-1.5 rounded-md border bg-card px-2.5 text-xs font-medium hover:bg-muted disabled:opacity-60"
      >
        {busy ? (
          <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
        ) : (
          <GitMerge aria-hidden strokeWidth={2} className="size-3.5" />
        )}
        {t("factory.mergeAll.button")}
      </button>
      {said && <p className="text-xs text-muted-foreground">{said}</p>}
    </div>
  );
}
