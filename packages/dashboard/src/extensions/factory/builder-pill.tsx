// The builder in the page head, as one small pill: Bolt's face, his name with
// what he does ("Building 1 card"), and the switch. Off, his face is faded
// with a "zz" and the pill says what that means for the board: "Bolt is not
// working, so cards in To do wait". No banner. The switch answers at once and
// holds the asked position until the board confirms (held-switch.ts).

import { ArrowUpRight, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useFactoryState } from "@/api/live";
import type { FactoryView } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

import { BOLT_NAME, BoltFace } from "./bolt";
import { useHeldSwitch } from "./held-switch";

export function Builder({
  view,
  press,
  away,
}: Readonly<{
  view: FactoryView;
  press: (path: string, body?: object) => void;
  away: { href: string; site: string } | null;
}>) {
  return (
    <>
      <ReadAgain press={press} />
      <Pill view={view} press={press} />
      {away && <OpenAway away={away} />}
    </>
  );
}

// Read it again, as an icon beside the builder.
function ReadAgain({
  press,
}: Readonly<{ press: (path: string, body?: object) => void }>) {
  const t = useTranslation().t;
  const [reading, setReading] = useState(false);
  return (
    <Button
      variant="ring"
      size="icon-sm"
      aria-label={t("factory.readAgain")}
      title={t("factory.readAgain")}
      onClick={() => {
        setReading(true);
        setTimeout(() => {
          setReading(false);
        }, 900);
        press("/api/work/refresh");
      }}
    >
      <RefreshCw
        aria-hidden
        strokeWidth={2}
        className={cn("size-[15px]", reading && "animate-spin")}
      />
    </Button>
  );
}

function OpenAway({
  away,
}: Readonly<{ away: { href: string; site: string } }>) {
  const t = useTranslation().t;
  return (
    <Button asChild variant="ring" size="pill">
      <a href={away.href} target="_blank" rel="noreferrer">
        <ArrowUpRight aria-hidden className="size-4" />
        {t("factory.openOn", { site: away.site })}
      </a>
    </Button>
  );
}

function Pill({
  view,
  press,
}: Readonly<{
  view: FactoryView;
  press: (path: string, body?: object) => void;
}>) {
  const t = useTranslation().t;
  // The switch's position comes from the live state, which changes at once
  // when it is flipped; the board's own reading comes only with the next read.
  const { state } = useFactoryState();
  const actual =
    (state?.mode === "factory" ? state.work?.builder.on : undefined) ??
    view.builder.on;
  const [on, flip] = useHeldSwitch(actual, (next) => {
    press("/api/builder", { on: next });
  });
  const name = BOLT_NAME;
  return (
    <label
      className={cn(
        "inline-flex min-h-9 min-w-0 items-center gap-2 rounded-full border border-border bg-card pr-3 pl-1.5 text-[12.5px] transition-colors",
        !on && "text-muted-foreground",
      )}
    >
      <span className="relative grid size-6 flex-none place-items-center">
        <BoltFace
          size={24}
          asleep={!on}
          className={cn(
            "transition-opacity",
            !on && "opacity-50",
            on && view.builder.working && "motion-safe:animate-bob",
          )}
        />
        {!on && (
          <span
            aria-hidden
            className="absolute -top-1.5 -right-2 text-[9px] font-semibold text-muted-foreground motion-safe:animate-breathe"
          >
            {t("factory.builder.zz")}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 sm:whitespace-nowrap">
        {on ? (
          <>
            <span className="font-semibold text-foreground">{name}</span>
            <span className="text-muted-foreground">
              {builderWords(view.builder, t)}
            </span>
          </>
        ) : (
          t("factory.builder.off", { name })
        )}
      </span>
      <Switch
        aria-label={t("factory.builder.switch", { name })}
        checked={on}
        onCheckedChange={flip}
      />
    </label>
  );
}

// Only how many cards are at work; which one and what it does is on the
// cards and in their panels.
function builderWords(builder: FactoryView["builder"], m: TFunction): string {
  if (builder.working)
    return m("factory.builder.building", {
      count: Math.max(builder.cards.length, 1),
    });
  return m("factory.builder.on");
}
