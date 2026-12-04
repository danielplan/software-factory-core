// A prototype's variants, each a box of its own side by side in the
// prototype's frame, to compare: its letter and name, how it differs in a
// line, its own screen (that variant live while the prototype runs, at its
// own address; its newest picture, or a sketch, until then), Open (that
// variant in a new tab), On your phone (that variant on the phone) and
// Choose this one: it becomes the prototype, the other boxes go, and the
// history notes what was chosen over what. Nothing switches between them.

import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";

import { OnYourPhone } from "./prototype-phone";
import { SCREEN } from "./prototype-screen";
import { Shown, shownOf } from "./prototype-view";
import type { Made, VariantCard } from "./variant-cards";

export function VariantBoxes({
  made,
  cards,
  run,
  state,
  start,
  canChoose,
  onChoose,
}: Readonly<{
  made: Made;
  cards: VariantCard[];
  run: VersionRun | undefined;
  // The made-up data shown in every box (?state=).
  state: string;
  start: (() => Promise<unknown>) | null;
  canChoose: boolean;
  onChoose: (variant: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <section
      aria-label={t("explore.board.versions.label")}
      className="nodrag flex items-start gap-3"
    >
      {cards.map((card, at) => (
        <Box
          key={card.key}
          card={card}
          title={`${made.key} · ${card.key} · ${card.name}`}
          at={at}
          run={run}
          shown={shownOf(run, made.opens, { variant: card.key, state })}
          start={start}
          canChoose={canChoose}
          onChoose={() => {
            onChoose(card.key);
          }}
        />
      ))}
    </section>
  );
}

function Box({
  card,
  title,
  at,
  run,
  shown,
  start,
  canChoose,
  onChoose,
}: Readonly<{
  card: VariantCard;
  title: string;
  at: number;
  run: VersionRun | undefined;
  shown: VersionRun | undefined;
  start: (() => Promise<unknown>) | null;
  canChoose: boolean;
  onChoose: () => void;
}>) {
  const t = useTranslation().t;
  const url = shown?.state === "running" ? shown.url : null;
  return (
    <article
      aria-label={title}
      className="grid flex-none content-start gap-2 rounded-[12px] border border-line-soft bg-card p-3 shadow-[0_1px_2px_rgb(20_24_36/0.06)]"
      style={{ width: SCREEN.width + 26 }}
    >
      <header className="flex min-w-0 items-center gap-1.5">
        <span className="inline-flex h-5 flex-none items-center rounded-full bg-[#e6eeff] px-1.5 text-[11px] font-medium text-[#2f5bb7]">
          {t("explore.board.versions.variantTag", { key: card.key })}
        </span>
        <span className="truncate text-[13px] font-semibold">{card.name}</span>
      </header>
      {card.difference && (
        <p
          title={card.difference}
          className="line-clamp-2 min-h-8 text-xs text-muted-foreground"
        >
          {card.difference}
        </p>
      )}
      <Shown
        run={run}
        shown={shown}
        title={title}
        at={at}
        start={start}
        picture={card.picture}
      />
      <div className="flex items-center gap-1.5">
        {url && (
          <Button size="sm" variant="outline" asChild>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              title={t("explore.board.versions.openHint", { key: card.key })}
            >
              <ExternalLink aria-hidden />
              {t("explore.board.versions.open")}
            </a>
          </Button>
        )}
        <OnYourPhone run={run} title={title} variant={card.key} />
        <Button
          size="sm"
          className="ml-auto"
          disabled={!canChoose}
          title={t("explore.board.versions.chooseHint")}
          onClick={onChoose}
        >
          {t("explore.board.versions.choose")}
        </Button>
      </div>
    </article>
  );
}
