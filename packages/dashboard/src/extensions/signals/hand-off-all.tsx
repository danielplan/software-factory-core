// "Hand off N clear ones", at the right end of Next when it holds more than
// one: hands off each of them, one after the other.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import type { useHandOffAll } from "./use-hand-off-all";

export type HandingAll = ReturnType<typeof useHandOffAll>;

export function NextAll({
  clear,
  all,
}: Readonly<{ clear: readonly SortGroup[]; all: HandingAll }>) {
  const t = useTranslation().t;
  if (clear.length < 2 && !all.busy) return null;
  return (
    <button
      type="button"
      disabled={all.busy}
      aria-busy={all.busy}
      onClick={() => {
        all.go(clear.map((one) => one.id));
      }}
      className="cursor-pointer rounded-md px-1.5 py-1 text-[12.5px] font-medium text-blue hover:bg-wash disabled:opacity-60"
    >
      {t("signals.sieve.handOffClear", { count: clear.length })}
    </button>
  );
}
