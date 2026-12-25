// After a round one line says what came of it, with "What went where" to
// open: each signal, where it went, and a way to move it to another ticket
// or to take it back to waiting.

import { X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortingView } from "@/api/schemas/signals";
import { SourceIcon } from "@/components/page-bits";

import { SieveFace } from "./sieve-bits";
import { resultOf } from "./result-words";
import type { Arrange } from "./use-arrange";
import { WentList } from "./went-list";

export function ResultRow({
  sorting,
  byId,
  arrange,
  onClose,
}: Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  arrange: Arrange;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-2 rounded-[14px] border border-border bg-panel px-3.5 py-[11px]">
      <div className="flex items-center gap-3">
        <SieveFace />
        <p className="m-0 min-w-0 flex-1 text-[14px] font-medium">
          {resultOf(sorting.last, t)}
        </p>
        <button
          type="button"
          aria-label={t("signals.sieve.close")}
          onClick={onClose}
          className="grid size-[30px] flex-none cursor-pointer place-items-center rounded-full text-faint hover:bg-secondary"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </div>
      <details
        className="ml-11 text-[13.5px]"
        open={open}
        onToggle={(event) => {
          setOpen(event.currentTarget.open);
        }}
      >
        <summary className="cursor-pointer py-1 font-medium text-blue">
          {t("signals.sieve.wentWhere")}
        </summary>
        {open && (
          <WentList
            sorting={sorting}
            byId={byId}
            arrange={arrange}
            icon={(source) => <SourceIcon source={source} size={22} />}
          />
        )}
      </details>
    </div>
  );
}
