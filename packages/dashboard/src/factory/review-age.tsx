// How long a card has waited in Review: a tag on its card ("Waiting 3 days"),
// calm grey under 2 days, amber from 2 days, red from a week; the words carry
// it, the colour only helps. Review cards are listed oldest first.
//
// PROTOTYPE: the board does not say when a card reached Review yet, so the
// times here are made up (madeUp), relative to now.

import { Clock } from "lucide-react";

import type { FactoryCard, FactoryView } from "@/api";
import { cn } from "@/lib/utils";

export type AgedCard = FactoryCard & { reviewSince?: string };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

type Tone = "calm" | "amber" | "red";

function toneOf(waited: number): Tone {
  if (waited >= 7 * DAY) return "red";
  if (waited >= 2 * DAY) return "amber";
  return "calm";
}

const TONES: Record<Tone, string> = {
  calm: "bg-muted text-muted-foreground",
  amber: "bg-warning/20 text-[#8a5a00]",
  red: "bg-destructive/10 text-[#b3302c]",
};

// "3 days", "5 hours", "less than an hour".
export function waitedWords(waited: number): string {
  const unit = (count: number, name: "day" | "hour" | "minute") =>
    new Intl.NumberFormat("en", {
      style: "unit",
      unit: name,
      unitDisplay: "long",
    }).format(count);
  if (waited >= DAY) return unit(Math.floor(waited / DAY), "day");
  if (waited >= HOUR) return unit(Math.floor(waited / HOUR), "hour");
  return unit(Math.max(1, Math.floor(waited / 60_000)), "minute");
}

export function AgeTag({ since }: Readonly<{ since: string }>) {
  const waited = Math.max(0, Date.now() - new Date(since).getTime());
  return (
    <span
      className={cn(
        "inline-flex h-[26px] max-w-full items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        TONES[toneOf(waited)],
      )}
    >
      <Clock aria-hidden strokeWidth={2} className="size-3 shrink-0" />
      Waiting {waitedWords(waited)}
    </span>
  );
}

// The oldest first; a card with no time goes last.
export function oldestFirst(cards: AgedCard[]): AgedCard[] {
  const time = (card: AgedCard) =>
    card.reviewSince ? new Date(card.reviewSince).getTime() : Infinity;
  return [...cards].sort((a, b) => time(a) - time(b));
}

// Made-up hours in Review, for trying it: 3 hours, 2 days, 9 days.
const MADE_UP: { title: string; hours: number }[] = [
  { title: "Retry the sync job when it fails (made up)", hours: 9 * 24 },
  { title: "Show prices with tax in the basket (made up)", hours: 50 },
  { title: "Fix the empty state on Signals (made up)", hours: 3 },
];

const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();

// The board as the prototype shows it: every Review card with a made-up
// time, and at least three of them (without a board, a made-up board).
export function madeUp(view: FactoryView): FactoryView {
  const columns: FactoryView["columns"] = view.connected
    ? view.columns
    : [
        { id: "todo", title: "To do", cards: [] },
        { id: "building", title: "Building", cards: [] },
        { id: "review", title: "Review", cards: [] },
        { id: "done", title: "Done", cards: [] },
      ];
  return {
    ...view,
    connected: true,
    columns: columns.map((column) => {
      if (column.id !== "review") return column;
      const real = column.cards.map((card, at) => ({
        ...card,
        reviewSince: ago(MADE_UP[at % MADE_UP.length]?.hours ?? 3),
      }));
      const extra = MADE_UP.slice(real.length).map((one, at) => ({
        number: 900 + at,
        title: one.title,
        url: "",
        from: null,
        fix: false,
        type: null,
        reviewSince: ago(one.hours),
      }));
      return { ...column, cards: [...real, ...extra] };
    }),
  };
}
