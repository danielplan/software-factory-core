// The chips under the title: one for each kind of source the signals came
// from; tapping one shows only the things from it, tapping it again shows all.
// Only the picked one is a little bolder, and no chip counts anything. Add
// interviews or notes, the page's one blue button, sits right beside them.

import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { SourceIcon } from "@/components/page-bits";
import { cn } from "@/lib/utils";

import { AddButton } from "./add-button";

export function SourceChips({
  signals,
  source,
  onPick,
  onAdd,
}: Readonly<{
  signals: SignalRow[];
  source: SignalRow["source"] | null;
  onPick: (source: SignalRow["source"] | null) => void;
  onAdd: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {[...new Set(signals.map((one) => one.source))].map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={source === kind}
          onClick={() => {
            onPick(source === kind ? null : kind);
          }}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-panel py-1 pr-3 pl-1.5 text-[13px] hover:bg-hover",
            source === kind && "border-foreground bg-secondary font-medium",
          )}
        >
          <SourceIcon source={kind} size={22} />
          {t(`words.sources.${kind}`)}
        </button>
      ))}
      <AddButton onClick={onAdd} />
    </div>
  );
}
