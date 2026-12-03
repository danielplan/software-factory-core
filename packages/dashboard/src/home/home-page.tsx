// Home: what waits for the team, in two blocks. "Waiting for you" lists the
// questions the factory stopped on and the cards in Review; "Reviews" lists
// the cards in Review alone. Each review row says how long it has waited
// (review-age.tsx), the oldest first, so none is forgotten.
//
// PROTOTYPE: the times are made up, and a made-up question shows when the
// factory is not asking anything.

import { Eye, MessageCircleQuestion } from "lucide-react";

import type { FactoryView } from "@/api";
import { PageHead } from "@/components/page-head";
import {
  type AgedCard,
  AgeTag,
  madeUp,
  oldestFirst,
} from "@/factory/review-age";
import { type Read, useRead } from "@/lib/use-read";
import { CARD } from "@/signals/bits";

type Row = {
  key: string;
  kind: "Review" | "Question";
  number: number;
  title: string;
  since?: string;
};

function reviewRows(cards: AgedCard[]): Row[] {
  return oldestFirst(cards).map((card) => ({
    key: `review-${String(card.number)}`,
    kind: "Review",
    number: card.number,
    title: card.title,
    since: card.reviewSince,
  }));
}

export function HomePage() {
  const { data } = useRead("/api/kobble/factory") as Read<FactoryView>;
  if (!data) return <PageHead title="Home" />;
  const view = madeUp(data);
  const reviews = reviewRows(
    view.columns.find((column) => column.id === "review")?.cards ?? [],
  );
  const questions: Row[] =
    view.waiting.length > 0
      ? view.waiting.map((one) => ({
          key: `question-${String(one.number)}`,
          kind: "Question",
          number: one.number,
          title: one.ask?.question ?? one.title,
        }))
      : [
          {
            key: "question-made-up",
            kind: "Question",
            number: 903,
            title: "Which tax rate should the basket use? (made up)",
          },
        ];
  return (
    <>
      <PageHead title="Home" about="What waits for you." />
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Block title="Waiting for you" rows={[...questions, ...reviews]} />
        <Block title="Reviews" rows={reviews} />
      </div>
    </>
  );
}

function Block({ title, rows }: Readonly<{ title: string; rows: Row[] }>) {
  return (
    <section aria-label={title} className={CARD}>
      <h2 className="flex items-center gap-2 px-5 pt-4 pb-2 font-semibold">
        {title}
        <span className="text-[12.5px] font-normal text-muted-foreground">
          {rows.length}
        </span>
      </h2>
      <ul>
        {rows.map((row) => (
          <li key={row.key} className="border-t border-border first:border-t-0">
            <a
              href="#build"
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-3 hover:bg-muted"
            >
              <span className="text-muted-foreground">
                {row.kind === "Review" ? (
                  <Eye aria-hidden strokeWidth={2} className="size-4" />
                ) : (
                  <MessageCircleQuestion
                    aria-hidden
                    strokeWidth={2}
                    className="size-4"
                  />
                )}
                <span className="sr-only">{row.kind}</span>
              </span>
              <span className="min-w-0 flex-1 basis-48 leading-[1.35] font-semibold [overflow-wrap:anywhere]">
                <span className="mr-1.5 font-normal text-muted-foreground">
                  #{row.number}
                </span>
                {row.title}
              </span>
              {row.since && <AgeTag since={row.since} />}
            </a>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="px-5 pb-4 text-[13px] text-faint">Nothing here</li>
        )}
      </ul>
    </section>
  );
}
