// The reviewers on the board: while one looks, it sits on the corner of the
// thing the team pointed it at and says what it is doing; when it asks one
// thing back, its question is there to answer; once it looked, a pill on
// each thing its notes are about says how many wait there, and opens them.

import { useInternalNode, ViewportPortal } from "@xyflow/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";

import { useReviewsPanel } from "./panel-state";
import { type Review, SEATS } from "./who";

// What shows at each thing: a reviewer looking or asking where the team
// pointed it, and the open notes of each reviewer about that thing (a look
// at the whole board can leave notes on several things).
type Mark = { key: string; thing: string; review: Review; count: number };

function marksOf(page: ExplorationPage): Mark[] {
  const marks = new Map<string, Mark>();
  for (const review of page.reviews) {
    if (
      review.on &&
      (review.status === "looking" || review.status === "asking")
    )
      marks.set(`${review.by}/${review.on}/now`, {
        key: `${review.id}/now`,
        thing: review.on,
        review,
        count: 0,
      });
    for (const note of review.notes) {
      if (note.state !== "open" || !note.on) continue;
      const key = `${review.by}/${note.on}`;
      const was = marks.get(key);
      marks.set(key, {
        key,
        thing: note.on,
        review,
        count: (was?.count ?? 0) + 1,
      });
    }
  }
  return [...marks.values()];
}

export function ReviewsOnTheBoard({
  page,
}: Readonly<{ page: ExplorationPage }>) {
  const rows = new Map<string, number>();
  return (
    <ViewportPortal>
      {marksOf(page).map((mark) => {
        const row = rows.get(mark.thing) ?? 0;
        rows.set(mark.thing, row + 1);
        return <AtThing key={mark.key} page={page} mark={mark} row={row} />;
      })}
    </ViewportPortal>
  );
}

function AtThing({
  page,
  mark,
  row,
}: Readonly<{ page: ExplorationPage; mark: Mark; row: number }>) {
  const node = useInternalNode(mark.thing);
  if (!node) return null;
  const { x, y } = node.internals.positionAbsolute;
  const width = node.measured.width ?? 0;
  return (
    <div
      className="pointer-events-auto absolute z-20 flex flex-col items-start gap-1.5"
      style={{
        transform: `translate(${String(x + 12 + row * 170)}px, ${String(y - 50)}px)`,
        maxWidth: Math.max(width, 280),
      }}
    >
      <Shown page={page} mark={mark} />
    </div>
  );
}

function Shown({
  page,
  mark,
}: Readonly<{ page: ExplorationPage; mark: Mark }>) {
  const { review } = mark;
  if (mark.count > 0) return <NotesPill review={review} count={mark.count} />;
  if (review.status === "asking") return <Asking page={page} review={review} />;
  return <Looking review={review} />;
}

function Head({ review }: Readonly<{ review: Review }>) {
  return (
    <KoboldHead
      size={40}
      hat={SEATS[review.by].hat}
      color={SEATS[review.by].color}
    />
  );
}

function Looking({ review }: Readonly<{ review: Review }>) {
  const t = useTranslation().t;
  const doing = review.doing ? review.doing.slice(0, 70) : null;
  return (
    <div className="flex items-center gap-2">
      <Head review={review} />
      <span className="flex min-w-0 items-center gap-2 truncate rounded-full border border-border bg-card px-3 py-1 text-[12px] text-muted-foreground shadow-card">
        <span
          aria-hidden
          className="size-3 animate-spin rounded-full border-2 border-border border-t-foreground"
        />
        {doing ?? t("explore.reviewers.looking")}
      </span>
    </div>
  );
}

function NotesPill({
  review,
  count,
}: Readonly<{ review: Review; count: number }>) {
  const t = useTranslation().t;
  const panel = useReviewsPanel();
  return (
    <button
      type="button"
      onClick={() => {
        panel.show(review.id);
      }}
      className="flex items-center gap-1.5 rounded-full border border-border bg-card py-0.5 pr-3 pl-0.5 text-[12px] font-medium shadow-card hover:bg-surface"
      style={{ color: SEATS[review.by].color }}
    >
      <KoboldHead
        size={24}
        hat={SEATS[review.by].hat}
        color={SEATS[review.by].color}
      />
      {t("explore.reviewers.notesPill", {
        name: t(`explore.reviewers.name.${review.by}`),
        count,
      })}
    </button>
  );
}

function Asking({
  page,
  review,
}: Readonly<{ page: ExplorationPage; review: Review }>) {
  const t = useTranslation().t;
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const answer = (text: string) =>
    post("/api/kobble/explorations/review/answer", {
      id: page.exploration.id,
      review: review.id,
      text,
    }).catch((error: unknown) => {
      setProblem(messageOf(error));
    });
  return (
    <div className="flex items-start gap-2">
      <Head review={review} />
      <div className="w-72 rounded-2xl border border-border bg-card p-3 text-[13px] shadow-card">
        <p
          className="text-[11.5px] font-semibold"
          style={{ color: SEATS[review.by].color }}
        >
          {t("explore.reviewers.asksFirst", {
            name: t(`explore.reviewers.name.${review.by}`),
          })}
        </p>
        <p className="mt-1 leading-snug">{review.question}</p>
        <form
          className="mt-2 flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (words.trim()) void answer(words.trim());
          }}
        >
          <input
            value={words}
            onChange={(event) => {
              setWords(event.target.value);
            }}
            placeholder={t("explore.reviewers.yourAnswer")}
            className="min-w-0 flex-1 rounded-lg border border-border px-2 py-1 text-[12.5px] outline-none focus:border-ring"
          />
          <Button
            size="sm"
            disabled={!words.trim()}
            onClick={() => answer(words.trim())}
          >
            {t("explore.reviewers.answer")}
          </Button>
        </form>
        {problem && (
          <p className="mt-1.5 text-[12px] text-destructive">{problem}</p>
        )}
      </div>
    </div>
  );
}
