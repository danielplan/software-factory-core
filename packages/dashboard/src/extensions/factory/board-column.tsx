// One column of the Factory board: its name and what it means, and its
// cards, each rising in after the one above; Done shows its latest cards,
// the rest under Show all. To do shows the Planned cards above its own
// (planned-cards.tsx). Review has the auto-merge switch and Merge all.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryView } from "@/api/schemas/factory";

import { AutoMerge } from "./auto-merge";
import { Card } from "./board-card";
import { COLUMN_COLOURS, ColumnIcon } from "./column-icon";
import { MergeAll } from "./merge-all";
import { PlannedCards } from "./planned-cards";

const DONE_SHOWN = 6;

export function Column({
  column,
  now,
}: Readonly<{
  column: FactoryView["columns"][number];
  now: FactoryView["builder"]["now"];
}>) {
  const t = useTranslation().t;
  const [all, setAll] = useState(false);
  const colour = COLUMN_COLOURS[column.id];
  // Planned cards wait above To do's own, for Let in.
  const planned = column.cards.filter((card) => card.planned);
  const own = column.cards.filter((card) => !card.planned);
  const cut = column.id === "done" && !all && own.length > DONE_SHOWN;
  const cards = cut ? own.slice(0, DONE_SHOWN) : own;
  return (
    <section
      aria-label={t(`factory.columns.${column.id}`)}
      className="flex min-h-0 flex-col rounded-xl border"
      style={{
        backgroundColor: `color-mix(in srgb, ${colour} 6%, #fafafa)`,
        borderColor: `color-mix(in srgb, ${colour} 16%, #e6e6ea)`,
      }}
    >
      <header className="grid gap-0.5 px-3.5 pt-3 pb-2.5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold">
          <ColumnIcon column={column.id} />
          <span style={{ color: colour }}>
            {t(`factory.columns.${column.id}`)}
          </span>
          <span
            className="ml-auto grid h-5 min-w-5 place-items-center rounded-md px-1.5 text-[11px] font-semibold"
            style={{
              color: colour,
              backgroundColor: `color-mix(in srgb, ${colour} 14%, transparent)`,
            }}
          >
            {own.length}
          </span>
        </h2>
        <p className="pl-[23px] text-xs text-muted-foreground">
          {t(`factory.means.${column.id}`)}
        </p>
        {column.id === "review" && <AutoMerge />}
        {column.id === "review" && column.cards.length > 0 && <MergeAll />}
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {column.id === "todo" && <PlannedCards cards={planned} />}
        {cards.map((card, at) => (
          <Card
            key={card.number}
            card={card}
            at={at}
            now={now[card.number] ?? null}
          />
        ))}
        {own.length === 0 && (
          <p className="rounded-lg border border-dashed border-current/15 px-3 py-4 text-center text-xs text-faint">
            {t("factory.nothingHere")}
          </p>
        )}
        {cut && (
          <button
            type="button"
            onClick={() => {
              setAll(true);
            }}
            className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-card hover:text-foreground"
          >
            {t("factory.showAll", { n: own.length })}
          </button>
        )}
      </div>
    </section>
  );
}
