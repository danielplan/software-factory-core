// The things from before tickets stay on this computer until the team puts
// them on the board, once: this says how many there are and how many issues
// that makes (one that is somebody's own issue already makes none).

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";

import { PillButton } from "./sieve-bits";

export function PutOnBoard({
  groups,
  byId,
  onSaid,
}: Readonly<{
  groups: readonly SortGroup[];
  byId: ReadonlyMap<string, SignalRow>;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const [busy, setBusy] = useState(false);
  const here = groups.filter((group) => !group.ticket);
  if (here.length === 0) return null;
  const made = here.filter(
    (group) =>
      group.signals.length > 1 || !byId.get(group.signals[0] ?? "")?.issue,
  ).length;
  const put = () => {
    setBusy(true);
    post("/api/kobble/signals/tickets", {}).then(
      () => {
        setBusy(false);
      },
      (error: unknown) => {
        setBusy(false);
        onSaid(messageOf(error));
      },
    );
  };
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2.5 rounded-[14px] border border-border bg-panel px-4 py-3 text-[13.5px]">
      <p className="m-0 min-w-[180px] flex-1">
        {t("signals.sieve.board.here", {
          count: here.length,
          issues: t("signals.sieve.board.issues", { count: made }),
        })}
      </p>
      <PillButton tone="grey" busy={busy} onClick={put}>
        {busy ? t("signals.sieve.board.putting") : t("signals.sieve.board.put")}
      </PillButton>
    </div>
  );
}
