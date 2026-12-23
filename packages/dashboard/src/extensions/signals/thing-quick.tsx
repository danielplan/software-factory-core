// What a signal's row offers without opening it: Explore on every signal,
// Try it out (Try again, or Stop while Sieve is at it) and Hand off (or Add
// to #N, when an open card is the same) on a bug only, as
// round-cornered buttons whose words give way to the icon on a phone, and a
// small X for Dismiss.

import type { TFunction } from "i18next";
import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { cn } from "@/lib/utils";

import { Icon, PILL_TONE, type PillTone } from "./sieve-bits";
import { tryOutButton } from "./try-out-words";
import type { Doing } from "./use-thing-act";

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
  doing,
  act,
}: Readonly<{
  group: SortGroup;
  // Whether it is a bug that can be handed off now.
  handOff: boolean;
  disabled: boolean;
  // Being handed off or dismissed: that button spins, the others rest.
  doing: Doing | null;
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
          label={
            doing === "handoff"
              ? t("signals.sieve.handingOff")
              : handOffWords(group, t)
          }
          icon="handoff"
          tone="grey"
          spinning={doing === "handoff"}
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
        aria-busy={doing === "dismiss"}
        disabled={disabled}
        onClick={() => {
          act("dismiss");
        }}
        className="grid size-7 place-items-center rounded-full text-faint transition-[background,transform] duration-150 hover:bg-secondary hover:text-foreground active:scale-90 disabled:opacity-50 aria-busy:opacity-100"
      >
        {doing === "dismiss" ? <Spinner /> : <Icon name="dismiss" />}
      </button>
    </span>
  );
}

function Spinner() {
  return (
    <LoaderCircle
      aria-hidden
      className="size-[14px] flex-none motion-safe:animate-spin"
    />
  );
}

function QuickAct({
  label,
  icon,
  tone,
  spinning = false,
  disabled,
  onClick,
}: Readonly<{
  spinning?: boolean;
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
      aria-busy={spinning}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium transition-[background,transform] duration-150 active:scale-95 disabled:opacity-50 aria-busy:opacity-100",
        PILL_TONE[tone],
      )}
    >
      {spinning ? <Spinner /> : <Icon name={icon} />}
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
}
