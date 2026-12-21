// The builder's suggested answers on a stuck card: a click sends one at once
// as the answer. The picked one shows a spinner; the others dim and lock
// until the answer is on the card.

import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { Stuck } from "@/lib/stuck-view";
import { cn } from "@/lib/utils";

export function QuickPicks({
  ask,
  sending,
  onPick,
}: Readonly<{
  ask: NonNullable<Stuck["ask"]>;
  // The key of the answer on its way, once one was picked.
  sending: string | null;
  onPick: (key: string, answer: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div
      role="group"
      aria-label={t("builder.stuck.pick")}
      aria-busy={sending !== null}
      className="mt-1 grid gap-1"
    >
      {ask.answers.map((pick) => {
        const on = sending === pick.key;
        return (
          <button
            key={pick.key}
            type="button"
            disabled={sending !== null}
            onClick={() => {
              onPick(pick.key, pick.answer);
            }}
            className={cn(
              "flex items-start gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-left text-xs transition-opacity",
              on ? "border-foreground/40 bg-wash" : "border-border",
              sending !== null && !on && "opacity-50",
            )}
          >
            <span className="w-3 font-semibold">{pick.key}</span>
            <span className="flex-1 leading-snug">
              {pick.answer}
              {pick.means && (
                <span className="block text-muted-foreground">
                  {pick.means}
                </span>
              )}
            </span>
            {ask.suggested === pick.key && !on && (
              <span className="rounded-full bg-panel px-1.5 py-px text-[11px] text-muted-foreground">
                {t("builder.stuck.suggested")}
              </span>
            )}
            {on && (
              <LoaderCircle
                aria-hidden
                className="size-3.5 flex-none animate-spin"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
