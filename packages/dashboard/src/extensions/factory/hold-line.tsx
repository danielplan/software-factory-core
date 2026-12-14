// One quiet line at the top of the Build page while no new card starts
// because a new Kobble waits for the jobs under way: what it waits for, as
// links to those cards, and what starts after. It goes with the hold, when
// the factory starts again on the new Kobble (hold-words.ts has the words).

import { Hourglass } from "lucide-react";
import { use } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryView } from "@/api/client";
import { useLocale } from "@/i18n/use-t";

import { OpenCard } from "./board-card";
import { holdParts } from "./hold-words";

export function HoldLine({ hold }: Readonly<{ hold: FactoryView["hold"] }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const open = use(OpenCard);
  if (!hold) return null;
  return (
    <p
      role="status"
      className="flex items-start gap-2 text-[13px] text-muted-foreground"
    >
      <Hourglass
        aria-hidden
        strokeWidth={2}
        className="mt-0.5 size-3.5 flex-none"
      />
      <span>
        {holdParts(hold, t, locale).map((part, at) =>
          "card" in part ? (
            <button
              // The same card never shows twice in one line.
              key={part.card}
              type="button"
              className="font-medium text-foreground underline underline-offset-2"
              onClick={() => {
                open(part.card);
              }}
            >
              #{part.card}
            </button>
          ) : (
            <span key={`${String(at)}-${part.text}`}>{part.text}</span>
          ),
        )}
      </span>
    </p>
  );
}
