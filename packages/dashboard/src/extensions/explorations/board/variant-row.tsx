// A prototype's variants, each its own card side by side in the prototype's
// frame, to compare: its picture (the newest taken, a sketch until then),
// its letter and name, how it differs in a line, Try it (it shows on the
// screen below), Open (in a new tab, while it runs) and Choose this one: it
// becomes the prototype, the other variants go (their cards too), and the
// history notes what was chosen over what.

import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { VariantCard } from "./variant-cards";

export function VariantRow({
  cards,
  url,
  canChoose,
  onTry,
  onChoose,
}: Readonly<{
  cards: VariantCard[];
  // Where the prototype runs, with the variant to open; none when it does
  // not run.
  url: (variant: string) => string | null;
  canChoose: boolean;
  onTry: (variant: string) => void;
  onChoose: (variant: string) => void;
}>) {
  const t = useTranslation().t;
  if (cards.length === 0) return null;
  return (
    <section
      aria-label={t("explore.board.versions.label")}
      className="nodrag grid gap-2.5"
      style={{ gridTemplateColumns: `repeat(${String(cards.length)}, 1fr)` }}
    >
      {cards.map((card) => (
        <Variant
          key={card.key}
          card={card}
          url={url(card.key)}
          canChoose={canChoose}
          onTry={() => {
            onTry(card.key);
          }}
          onChoose={() => {
            onChoose(card.key);
          }}
        />
      ))}
    </section>
  );
}

function Variant({
  card,
  url,
  canChoose,
  onTry,
  onChoose,
}: Readonly<{
  card: VariantCard;
  url: string | null;
  canChoose: boolean;
  onTry: () => void;
  onChoose: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <article
      aria-label={`${card.key} · ${card.name}`}
      className={cn(
        "grid min-w-0 content-start gap-1.5 rounded-[11px] border bg-card p-2",
        card.shown ? "border-blue/45 bg-wash" : "border-line-soft",
      )}
    >
      <button
        type="button"
        title={t("explore.board.versions.tryItHint")}
        onClick={onTry}
        className="block overflow-hidden rounded-[7px] bg-[#f3f4f7] shadow-[0_0_0_1px_var(--line-soft)]"
      >
        <Picture card={card} />
      </button>
      <div className="text-[12.5px] leading-snug font-semibold">
        {card.key} · {card.name}
      </div>
      {card.difference && (
        <p
          title={card.difference}
          className="line-clamp-2 text-xs text-muted-foreground"
        >
          {card.difference}
        </p>
      )}
      <div className="flex items-center gap-1">
        <Button
          size="xs"
          variant="ghost"
          aria-pressed={card.shown}
          title={t("explore.board.versions.tryItHint")}
          onClick={onTry}
        >
          {card.shown
            ? t("explore.board.versions.onScreen")
            : t("explore.board.versions.tryIt")}
        </Button>
        {url && (
          <Button size="xs" variant="ghost" asChild>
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
      </div>
      <Button
        size="pill-sm"
        variant="outline"
        disabled={!canChoose}
        title={t("explore.board.versions.chooseHint")}
        onClick={onChoose}
      >
        {t("explore.board.versions.choose")}
      </Button>
    </article>
  );
}

// The variant's newest picture, or a sketch of a screen with its letter.
function Picture({ card }: Readonly<{ card: VariantCard }>) {
  const t = useTranslation().t;
  if (card.picture)
    return (
      <img
        src={card.picture}
        alt={t("explore.board.versions.pictureOf", { key: card.key })}
        className="aspect-[16/10] w-full object-cover object-top"
        loading="lazy"
      />
    );
  return (
    <div
      role="img"
      aria-label={t("explore.board.versions.noPicture")}
      className="grid aspect-[16/10] w-full place-items-center text-[22px] font-semibold text-faint"
    >
      {card.key}
    </div>
  );
}
