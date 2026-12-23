// One bug Sieve found on the way: its title, steps, what happened and what
// should happen, and Add as a signal (or Added, once the team has).

import { Check, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { PillButton } from "./sieve-bits";
import { TryOutFacts } from "./try-out-facts";
import { TryOutSteps } from "./try-out-steps";

type Other = NonNullable<SortGroup["tryOut"]>["others"][number];

export function TryOutOther({
  other,
  busy,
  onAdd,
}: Readonly<{ other: Other; busy: boolean; onAdd: () => void }>) {
  const t = useTranslation().t;
  return (
    <li className="grid gap-1.5 rounded-[12px] border border-line-soft bg-panel px-3 py-2.5">
      <span className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
        <span className="min-w-0 flex-1">
          <b className="text-[13.5px] font-medium break-words">{other.title}</b>
          <span className="block text-[11.5px] text-muted-foreground">
            {t("signals.sieve.tryOut.foundBy")}
          </span>
        </span>
        {other.added ? (
          <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-solved-foreground">
            <Check aria-hidden className="size-3.5" />
            {t("signals.sieve.tryOut.added")}
          </span>
        ) : (
          <PillButton tone="grey" disabled={busy} onClick={onAdd}>
            <Plus aria-hidden className="size-3.5" />
            {t("signals.sieve.tryOut.add")}
          </PillButton>
        )}
      </span>
      {other.steps.length > 0 && <TryOutSteps steps={other.steps} />}
      <TryOutFacts happened={other.happened} expected={other.expected} />
    </li>
  );
}
