// The chips above the list: one for each kind of source the signals came
// from, with how many; tapping one shows only those, tapping it again shows
// all. Add, at the end, puts something in for Sieve to read.

import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { SourceIcon } from "@/components/page-bits";
import { cn } from "@/lib/utils";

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
  const counts = new Map<SignalRow["source"], number>();
  for (const one of signals)
    counts.set(one.source, (counts.get(one.source) ?? 0) + 1);
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {[...counts].map(([kind, count]) => (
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
          <span className="text-muted-foreground">{count}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onAdd}
        className="ml-auto flex cursor-pointer items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#2a3042]"
      >
        <Plus aria-hidden className="size-[15px]" strokeWidth={2.2} />
        {t("signals.add.button")}
      </button>
    </div>
  );
}
