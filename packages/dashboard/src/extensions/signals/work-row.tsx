// While Sieve works, the stack is one slim row: Sieve's face, what it does
// right now in a few words, how far it is, Stop, and a thin line along the
// bottom. The count and the line move only when something is done.

import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { SortingView } from "@/api/schemas/signals";

import { SieveFace } from "./sieve-bits";

export function WorkRow({
  sorting,
  onSaid,
}: Readonly<{ sorting: SortingView; onSaid: (said: string) => void }>) {
  const t = useTranslation().t;
  const done = sorting.progress?.done ?? 0;
  const of = sorting.progress?.of ?? 0;
  return (
    <div className="relative mb-2 flex items-center gap-3 overflow-hidden rounded-[14px] border border-border bg-panel py-[11px] pr-4 pb-[13px] pl-3.5">
      <SieveFace />
      <p
        role="status"
        className="m-0 min-w-0 flex-1 truncate text-[14px] font-medium motion-safe:animate-pulse"
      >
        {sorting.doing ?? t("signals.sieve.reading")}
      </p>
      <span className="text-[13px] whitespace-nowrap text-muted-foreground">
        {t("signals.sieve.progress", { done, of })}
      </span>
      <button
        type="button"
        onClick={() => {
          post("/api/kobble/signals/stop", {}).catch((error: unknown) => {
            onSaid(messageOf(error));
          });
        }}
        className="cursor-pointer rounded-md px-1.5 py-1 text-[12.5px] font-medium text-blue hover:bg-wash"
      >
        {t("signals.sieve.stop")}
      </button>
      <div
        role="progressbar"
        aria-label={t("signals.sieve.progressLabel")}
        aria-valuemin={0}
        aria-valuemax={of}
        aria-valuenow={done}
        className="absolute inset-x-0 bottom-0 h-[3px] bg-secondary"
      >
        <span
          className="block h-full bg-[#0f7f8c] motion-safe:transition-[width] motion-safe:duration-500"
          style={{
            width: `${String(of ? Math.round((done / of) * 100) : 0)}%`,
          }}
        />
      </div>
    </div>
  );
}
