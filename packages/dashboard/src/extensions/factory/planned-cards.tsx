// Planned: agreed work too big to build right now, above the To do cards.
// Each card has its title, the builder's estimate and Let in, which takes
// it into To do, where the builder takes it like any other card.

import { Hourglass, LogIn } from "lucide-react";
import { use, useState } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/client";
import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

import { OpenCard } from "./board-card";

export function PlannedCards({ cards }: Readonly<{ cards: FactoryCard[] }>) {
  const t = useTranslation().t;
  if (cards.length === 0) return null;
  return (
    <section aria-label={t("factory.planned.title")} className="grid gap-2">
      <header className="grid gap-0.5 px-1 pt-1">
        <h3 className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground">
          <Hourglass aria-hidden strokeWidth={2} className="size-3.5" />
          {t("factory.planned.title")}
          <span className="ml-auto text-[11px] font-semibold">
            {cards.length}
          </span>
        </h3>
        <p className="text-xs text-muted-foreground">
          {t("factory.planned.means")}
        </p>
      </header>
      {cards.map((card) => (
        <PlannedCard key={card.number} card={card} />
      ))}
    </section>
  );
}

function PlannedCard({ card }: Readonly<{ card: FactoryCard }>) {
  const t = useTranslation().t;
  const open = use(OpenCard);
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  return (
    <div className="grid gap-1.5 rounded-lg border border-dashed border-border bg-card px-3 py-2.5">
      <button
        type="button"
        onClick={() => {
          open(card.number);
        }}
        className="grid gap-1 text-left"
      >
        <span className="text-xs text-muted-foreground">#{card.number}</span>
        <span className="text-[13px] leading-[1.35] font-medium">
          {card.title}
        </span>
      </button>
      <div className="flex items-center gap-2">
        {card.estimate && (
          <span className="text-xs text-muted-foreground">
            {t("factory.planned.estimate", { time: card.estimate })}
          </span>
        )}
        <Button
          variant="ring"
          size="pill"
          className="ml-auto"
          disabled={sending}
          title={t("factory.planned.letInWhy", { number: card.number })}
          onClick={() => {
            setSending(true);
            setProblem(null);
            post("/api/work/let-in", { number: card.number }).then(
              () => {
                setSending(false);
              },
              (error: unknown) => {
                setSending(false);
                setProblem(messageOf(error));
              },
            );
          }}
        >
          <LogIn aria-hidden />
          {t("factory.planned.letIn")}
        </Button>
      </div>
      {problem && (
        <p role="alert" className="text-xs text-type-bug">
          {t("factory.planned.failed")}: {problem}
        </p>
      )}
    </div>
  );
}
