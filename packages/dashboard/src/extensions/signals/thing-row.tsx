// A signal as a small card of its own: the round icon of its type, its
// title and its short description. Tapping the card opens it in place
// (thing-open.tsx); Explore, Hand off (a bug only) and Dismiss are always
// there (thing-quick.tsx). Bolt still planning a bug says so under the
// title. One the team dismissed before says when, and how many said it since.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import { canHandOff } from "./hand-off-ready";
import { ThingOpen } from "./thing-open";
import { QuickActions } from "./thing-quick";
import { TypeIcon } from "./thing-type";
import { TryOutHintPill } from "./try-out-hint";
import { useThingAct } from "./use-thing-act";

function ThingWords({
  group,
  planning,
  line,
}: Readonly<{
  group: SortGroup;
  planning: boolean;
  line?: string | undefined;
}>) {
  const { t, i18n } = useTranslation();
  return (
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="text-[14.5px] font-medium break-words">
          {group.title}
        </span>
        {group.fresh.length > 0 && (
          <span className="rounded-full bg-wash px-2 py-px text-[11.5px] font-semibold text-blue">
            {t("signals.sieve.plusNew", { count: group.fresh.length })}
          </span>
        )}
        {group.type === "bug" && <TryOutHintPill tryOut={group.tryOut} />}
      </span>
      <span className="block text-[13px] break-words text-muted-foreground">
        {planning && group.type === "bug"
          ? t("signals.sieve.planning")
          : (line ?? (group.about || group.why))}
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
  line,
  onSaid,
}: Readonly<{
  line?: string;
  group: SortGroup;
  signals: SignalRow[];
  planning: boolean;
  // Handed off along with all the bugs: sliding away already.
  leaving?: boolean;
  onSaid: (said: string) => void;
}>) {
  const [open, setOpen] = useState(false);
  const acting = useThingAct(group, onSaid);
  const { busy, leaving: going, act } = acting;
  return (
    <article
      aria-label={group.title}
      className={cn(
        "group overflow-hidden rounded-[14px] border border-border bg-panel",
        going || leaving ? "animate-thing-out" : "animate-thing-in",
      )}
    >
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          <span className="mt-0.5 flex-none">
            <TypeIcon type={group.type} />
          </span>
          <ThingWords group={group} planning={planning} line={line} />
        </button>
        <QuickActions
          group={group}
          handOff={canHandOff(group, planning)}
          disabled={busy || leaving}
          act={act}
        />
      </div>
      {open && <ThingOpen group={group} signals={signals} acting={acting} />}
    </article>
  );
}
