// "What went where": each signal of the last round with where it went, and a
// choice to move it to another ticket or back to waiting.

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortingView } from "@/api/schemas/signals";

import type { Arrange } from "./use-arrange";

const WAITING = "";

export function WentList({
  sorting,
  byId,
  arrange,
  icon,
}: Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  arrange: Arrange;
  icon: (source: SignalRow["source"]) => ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <ul className="m-0 mt-2 grid list-none gap-3 p-0">
      {sorting.last.map((one) => {
        const signal = byId.get(one.signal);
        const words = signal?.text ?? one.title;
        return (
          <li key={one.signal} className="flex gap-3">
            {signal && icon(signal.source)}
            <div className="min-w-0 flex-1">
              <span className="line-clamp-2 break-words text-muted-foreground">
                {words}
              </span>
              <span className="block">
                {t(`signals.sieve.went.${one.how}`)}{" "}
                <b className="font-medium">{one.title}</b>
              </span>
              <select
                aria-label={t("signals.sieve.moveTo", { words })}
                value={one.ticket ?? WAITING}
                onChange={(event) => {
                  void arrange.move(one.signal, event.target.value || null);
                }}
                className="mt-1 max-w-full rounded-md border border-border bg-panel px-1.5 py-1 text-[12.5px]"
              >
                <option value={WAITING}>
                  {t("signals.sieve.backToWaiting")}
                </option>
                {sorting.groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.title}
                  </option>
                ))}
              </select>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
