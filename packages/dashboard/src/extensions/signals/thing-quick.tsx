// What a signal's row offers without opening it: Explore on every signal,
// Try it out (Try again, or Stop while Sieve is at it) and Hand off (or Add
// to #N, when an open card is the same) on a bug only, as
// round-cornered buttons whose words give way to the icon on a phone, and a
// small X for Dismiss.

import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { cn } from "@/lib/utils";

import { Icon, PILL_TONE, type PillTone } from "./sieve-bits";
import { tryOutButton } from "./try-out-words";

// The words of the hand-off button: Hand off, or Add to #N (the open card
// the signal is the same as).
export function handOffWords(group: SortGroup, t: TFunction): string {
  return group.card === null
    ? t("signals.sieve.handOff")
    : t("signals.sieve.addTo", { number: group.card });
}

export function QuickActions({
  group,
  handOff,
  disabled,
  act,
}: Readonly<{
  group: SortGroup;
  // Whether it is a bug that can be handed off now.
  handOff: boolean;
  disabled: boolean;
  act: (route: string) => void;
}>) {
  const t = useTranslation().t;
  const tryOut = tryOutButton(group);
  return (
    <span className="flex items-center gap-1">
      <QuickAct
        label={t("signals.sieve.explore")}
        icon="explore"
        tone="outline"
        disabled={disabled}
        onClick={() => {
          act("explore");
        }}
      />
      {tryOut && (
        <QuickAct
          label={t(`signals.sieve.tryOut.${tryOut.words}`)}
          icon={tryOut.words}
          tone="outline"
          disabled={disabled}
          onClick={() => {
            act(tryOut.route);
          }}
        />
      )}
      {group.type === "bug" && (
        <QuickAct
          label={handOffWords(group, t)}
          icon="handoff"
          tone="grey"
          disabled={disabled || !handOff}
          onClick={() => {
            act("handoff");
          }}
        />
      )}
      <button
        type="button"
        title={t("signals.sieve.menu.dismiss")}
        aria-label={t("signals.sieve.menu.dismiss")}
        disabled={disabled}
        onClick={() => {
          act("dismiss");
        }}
        className="grid size-7 place-items-center rounded-full text-faint transition-[background,transform] duration-150 hover:bg-secondary hover:text-foreground active:scale-90 disabled:opacity-50"
      >
        <Icon name="dismiss" />
      </button>
    </span>
  );
}

function QuickAct({
  label,
  icon,
  tone,
  disabled,
  onClick,
}: Readonly<{
  label: string;
  icon: "handoff" | "explore" | "tryIt" | "tryAgain" | "stop";
  tone: PillTone;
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
        "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium transition-[background,transform] duration-150 active:scale-95 disabled:opacity-50",
        PILL_TONE[tone],
      )}
    >
      <Icon name={icon} />
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
}
