// Who builds a card in Building: the account of the factory that took it,
// as initials and the account, or "This computer" for this factory's own;
// the whole sentence on hover. Several factories may build from one board (the owner's
// computer and a teammate's).

import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/client";

// An account's initials: its words, or its capitals inside one word
// ("SebastianoDruda" is SD, "danielplan" is D).
export function accountInitials(who: string): string {
  const words = who
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[\s._-]+/)
    .filter(Boolean);
  return words
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 2);
}

export function BuiltBy({ card }: Readonly<{ card: FactoryCard }>) {
  const t = useTranslation().t;
  const by = card.builtBy;
  if (!by) return null;
  const line = by.here ? t("factory.card.builtHere") : by.who;
  return (
    <span
      title={
        by.here
          ? t("factory.card.builtHereWhy", { who: by.who })
          : t("factory.card.builtElsewhere", { who: by.who })
      }
      className="flex w-full min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
    >
      <span
        aria-hidden
        className="grid size-[18px] flex-none place-items-center rounded-full bg-wash text-[9.5px] font-semibold text-wash-foreground"
      >
        {accountInitials(by.who)}
      </span>
      <span className="truncate">{line}</span>
    </span>
  );
}
