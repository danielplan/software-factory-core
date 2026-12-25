// The one button of a ticket, by the way it leaves (way-out.ts).

import { ArrowRight, FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { PillButton } from "./sieve-bits";
import type { Doing } from "./use-thing-act";
import { wayOf } from "./way-out";

export function MainButton({
  group,
  doing,
  disabled,
  tone,
  act,
}: Readonly<{
  group: SortGroup;
  doing: Doing | null;
  disabled: boolean;
  tone: "grey" | "blue";
  act: (route: string) => void;
}>) {
  const t = useTranslation().t;
  const way = wayOf(group);
  const explore = way === "open";
  const handed = () => {
    if (doing === "handoff") return t("signals.sieve.handingOff");
    if (group.card !== null)
      return t("signals.sieve.addTo", { number: group.card });
    return way === "easy"
      ? t("signals.sieve.yesDoIt")
      : t("signals.sieve.handOff");
  };
  const label = explore ? t("signals.sieve.explore") : handed();
  const Glyph = explore ? FlaskConical : ArrowRight;
  return (
    <PillButton
      tone={tone}
      busy={doing === "handoff"}
      disabled={disabled}
      onClick={() => {
        act(explore ? "explore" : "handoff");
      }}
    >
      <Glyph aria-hidden className="size-3.5" />
      <span className="max-sm:sr-only">{label}</span>
    </PillButton>
  );
}
