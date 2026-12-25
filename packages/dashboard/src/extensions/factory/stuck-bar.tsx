// Stuck: the cards that wait for the owner, above the board, only while one
// does. Each says its kind, how long it has waited and its title; a tap opens
// what it asks (stuck-popup.tsx). An answered card leaves the bar at once; the
// board's next reading has it on its way.

import { ChevronRight, CircleAlert } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { kindOf, type Stuck, stuckFor } from "@/lib/stuck-view";

import { KindChip } from "./stuck-kind";
import { StuckPopup } from "./stuck-popup";

export function StuckBar({ stuck }: Readonly<{ stuck: Stuck[] }>) {
  const t = useTranslation().t;
  const [sent, setSent] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const shown = stuck.filter((one) => !sent.includes(one.number));
  if (shown.length === 0) return null;
  const now = new Date();
  const chosen = shown.find((one) => one.number === open);
  const title = t("builder.stuck.title");
  return (
    <section
      aria-label={title}
      className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] px-4 py-3.5"
    >
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#9a6412]">
          <CircleAlert aria-hidden className="size-[15px] self-center" />
          {title}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t("builder.stuck.waiting", { count: shown.length })}
        </p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-2">
        {shown.map((one) => (
          <Tile
            key={one.number}
            one={one}
            now={now}
            onOpen={() => {
              setOpen(one.number);
            }}
          />
        ))}
      </div>
      {chosen && (
        <StuckPopup
          one={chosen}
          onClose={() => {
            setOpen(null);
          }}
          onSent={() => {
            setOpen(null);
            setSent((was) => [...was, chosen.number]);
          }}
        />
      )}
    </section>
  );
}

function Tile({
  one,
  now,
  onOpen,
}: Readonly<{ one: Stuck; now: Date; onOpen: () => void }>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="grid content-start gap-1.5 rounded-lg border border-border bg-card px-3 py-2.5 text-left transition-shadow hover:shadow-card motion-safe:animate-rise"
    >
      <span className="flex items-center gap-2">
        <KindChip kind={kindOf(one)} />
        <span className="ml-auto text-xs whitespace-nowrap text-muted-foreground">
          {stuckFor(one.since, now, t)}
        </span>
        <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" />
      </span>
      <span className="text-[13px] leading-[1.35] font-medium break-words">
        {one.title}
      </span>
    </button>
  );
}
