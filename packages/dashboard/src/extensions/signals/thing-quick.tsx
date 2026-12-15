// What a thing's row offers without opening it: the pills (Hand off, dark,
// only when its plan is clear; Explore, grey) and a small X for Dismiss, and
// the green check on its icon that says it is ready.

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { cn } from "@/lib/utils";

import { Icon } from "./sieve-bits";
import { buttonWords } from "./thing-open";

export function ReadyMark() {
  const t = useTranslation().t;
  return (
    <span
      role="img"
      title={t("signals.sieve.ready")}
      aria-label={t("signals.sieve.ready")}
      className="absolute -right-1 -bottom-1 grid size-[15px] place-items-center rounded-full bg-source-app text-white ring-2 ring-panel"
    >
      <Check aria-hidden strokeWidth={3} className="size-[10px]" />
    </span>
  );
}

export function QuickActions({
  group,
  ready,
  disabled,
  act,
}: Readonly<{
  group: SortGroup;
  ready: boolean;
  disabled: boolean;
  act: (route: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <span className="flex items-center gap-1.5">
      {ready && (
        <QuickAct
          label={buttonWords(group, t)}
          icon="handoff"
          dark
          disabled={disabled}
          onClick={() => {
            act("handoff");
          }}
        />
      )}
      <QuickAct
        label={t("signals.sieve.explore")}
        icon="explore"
        disabled={disabled}
        onClick={() => {
          act("explore");
        }}
      />
      <button
        type="button"
        title={t("signals.sieve.menu.dismiss")}
        aria-label={t("signals.sieve.menu.dismiss")}
        disabled={disabled}
        onClick={() => {
          act("dismiss");
        }}
        className="grid size-8 place-items-center rounded-full text-faint transition-[background,transform] duration-150 hover:bg-secondary hover:text-foreground active:scale-90 disabled:opacity-50"
      >
        <Icon name="dismiss" />
      </button>
    </span>
  );
}

function QuickAct({
  label,
  icon,
  dark = false,
  disabled,
  onClick,
}: Readonly<{
  label: string;
  icon: "handoff" | "explore";
  dark?: boolean;
  disabled: boolean;
  onClick: () => void;
}>) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-[background,transform] duration-150 active:scale-95 disabled:opacity-50",
        dark
          ? "bg-foreground text-white hover:bg-[#2a3042]"
          : "bg-secondary text-foreground hover:bg-[#e7e8ee]",
      )}
    >
      <Icon name={icon} />
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
}
