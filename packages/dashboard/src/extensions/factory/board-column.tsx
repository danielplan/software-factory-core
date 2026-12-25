// One column of the Factory board: its icon, name and count (no subtitle),
// and its cards, each rising in after the one above; Done shows its latest
// cards, the rest under Show all. To do shows the Planned cards above its own
// (planned-cards.tsx); its own are built from the top, and are dragged into
// another order (todo-cards.tsx). Building has "How it builds" at its head;
// Review has the Auto-merge pill at its head and a line saying what waits
// there (auto-merge.tsx).

import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryView } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

import { AutoMerge, MergeLine } from "./auto-merge";
import { Card } from "./board-card";
import type { MoveCard } from "./card-order";
import { BOLT_NAME } from "./bolt";
import { COLUMN_COLOURS, ColumnIcon } from "./column-icon";
import { HowItBuildsButton } from "./flow-dialog";
import { PlannedCards } from "./planned-cards";
import { TodoCards } from "./todo-cards";
import { orderProblem } from "@/i18n/server-texts";

const DONE_SHOWN = 6;

// Memoized like its cards (board-card.tsx): a column with the same content
// is not drawn again.
export const Column = memo(function Column({
  column,
  now,
  move,
  problem = null,
}: Readonly<{
  column: FactoryView["columns"][number];
  now: FactoryView["builder"]["now"];
  // Puts a card of To do after another one; none where the order stays.
  move?: MoveCard;
  // Why the order could not be saved.
  problem?: string | null;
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
      <ColumnHead column={column.id} count={own.length} />
      {problem !== null && (
        <p role="alert" className="px-3.5 pb-2 text-xs text-destructive">
          {t("factory.order.failed", { why: orderProblem(problem, t) })}
        </p>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {column.id === "todo" && <PlannedCards cards={planned} />}
        {move ? (
          <TodoCards cards={cards} now={now} move={move} />
        ) : (
          cards.map((card, at) => (
            <Card
              key={card.number}
              card={card}
              at={at}
              now={now[card.number] ?? null}
            />
          ))
        )}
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
});

// The column's icon, name and count, what stands at its right, and the line
// under them: To do's says the builder starts at the top, Review's what waits.
function ColumnHead({
  column,
  count,
}: Readonly<{
  column: FactoryView["columns"][number]["id"];
  count: number;
}>) {
  const t = useTranslation().t;
  const colour = COLUMN_COLOURS[column];
  return (
    <>
      {/* In a narrow column Review's pill goes under the name. */}
      <header
        className={cn(
          "flex items-center justify-between gap-2 px-3.5 pt-3 pb-2.5",
          column === "review" && "flex-wrap",
        )}
      >
        <h2 className="flex items-center gap-2 text-[13px] font-semibold">
          <ColumnIcon column={column} />
          <span style={{ color: colour }}>
            {t(`factory.columns.${column}`)}
          </span>
          {/* The count pops when it changes. */}
          <span
            key={count}
            className="grid h-5 min-w-5 place-items-center rounded-md px-1.5 text-[11px] font-semibold motion-safe:animate-pop"
            style={{
              color: colour,
              backgroundColor: `color-mix(in srgb, ${colour} 14%, transparent)`,
            }}
          >
            {count}
          </span>
        </h2>
        {column === "building" && <HowItBuildsButton />}
        {column === "review" && <AutoMerge />}
      </header>
      {column === "todo" && (
        <p className="-mt-1.5 px-3.5 pb-2.5 text-xs text-muted-foreground">
          {t("factory.order.top", { name: BOLT_NAME })}
        </p>
      )}
      {column === "review" && <MergeLine cards={count} />}
    </>
  );
}
