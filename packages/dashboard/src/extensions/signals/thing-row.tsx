// A thing as one row of the list: its source's icon, its title, its kind
// (bug, wish, feedback), the part of the product, where it came from and
// how many said it. Tapping the row opens it in place (thing-open.tsx);
// the quick actions (Hand off when its plan is clear, Explore, Dismiss) are
// always there, and a green check on its icon says it is ready. A thing the team
// dismissed before says when, and how many said it since.

import { useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { SourceIcon } from "@/components/page-bits";
import { cn } from "@/lib/utils";

import { isReady } from "./hand-off-ready";
import { ThingOpen } from "./thing-open";
import { QuickActions, ReadyMark } from "./thing-quick";
import { useThingAct } from "./use-thing-act";

const TYPE_TONE: Record<SortGroup["type"], string> = {
  bug: "bg-type-bug/10 text-type-bug",
  wish: "bg-type-request/10 text-type-request",
  feedback: "bg-type-feedback/10 text-type-feedback",
};

// Whose test it was, or where the signals came from.
export function fromOf(first: SignalRow | undefined, t: TFunction): string {
  if (first?.personaName)
    return t("signals.sieve.test", { name: first.personaName });
  return first ? t(`words.sources.${first.source}`) : "";
}

function ThingWords({
  group,
  first,
  count,
}: Readonly<{
  group: SortGroup;
  first: SignalRow | undefined;
  count: number;
}>) {
  const { t, i18n } = useTranslation();
  return (
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="text-[14px] font-medium">{group.title}</span>
        <span
          className={cn(
            "rounded-full px-2 py-px text-[11.5px] font-medium",
            TYPE_TONE[group.type],
          )}
        >
          {t(`signals.sieve.groupType.${group.type}`)}
        </span>
        {group.fresh.length > 0 && (
          <span className="rounded-full bg-wash px-2 py-px text-[11.5px] font-semibold text-blue">
            {t("signals.sieve.plusNew", { count: group.fresh.length })}
          </span>
        )}
      </span>
      <span className="block text-[12.5px] text-muted-foreground">
        {[
          group.area,
          fromOf(first, t),
          t("signals.sieve.said", { count: count }),
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
      {group.again && (
        <span className="block text-[12.5px] font-medium text-[#9a6b00]">
          {t("signals.sieve.again", {
            when: new Date(group.again.dismissed).toLocaleDateString(
              i18n.language,
              { day: "numeric", month: "short" },
            ),
            count: group.again.people,
          })}
        </span>
      )}
    </span>
  );
}

export function ThingRow({
  group,
  signals,
  planning,
  leaving = false,
  onSaid,
}: Readonly<{
  group: SortGroup;
  signals: SignalRow[];
  planning: boolean;
  // Handed off along with all the ready ones: sliding away already.
  leaving?: boolean;
  onSaid: (said: string) => void;
}>) {
  const [open, setOpen] = useState(false);
  const [first] = signals;
  const acting = useThingAct(group, onSaid);
  const { busy, leaving: going, act } = acting;
  const ready = isReady(group, planning);
  return (
    <article
      aria-label={group.title}
      className={cn(
        "group border-b border-line-soft last:border-b-0",
        going || leaving ? "animate-thing-out" : "animate-thing-in",
      )}
    >
      <div className="flex items-center gap-3 px-5 py-3 hover:bg-hover">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <span className="relative flex-none">
            {first ? (
              <SourceIcon source={first.source} size={30} />
            ) : (
              <span className="block size-[30px]" />
            )}
            {ready && <ReadyMark />}
          </span>
          <ThingWords group={group} first={first} count={signals.length} />
        </button>
        <QuickActions
          group={group}
          ready={ready}
          disabled={busy || leaving}
          act={act}
        />
      </div>
      {open && (
        <ThingOpen
          group={group}
          signals={signals}
          planning={planning}
          acting={acting}
        />
      )}
    </article>
  );
}
