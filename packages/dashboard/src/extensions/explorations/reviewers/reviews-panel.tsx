// The Reviews button in the top bar (how many notes and questions wait) and
// the panel it opens over the conversation: each look, newest first, with
// who looked at what and why it came (called by the team, through Doodle,
// or a raised hand), its question back, its sentence and its notes; and
// the team's house rules. A raised hand opened here goes
// down.

import { Glasses, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { callOver } from "./bench";
import { HouseRulesList } from "./house-rules";
import { PanelControls, RoundCard } from "./panel-look";
import { useReviewsPanel } from "./panel-state";
import { ReviewNote } from "./review-note";
import { type Review, SEATS, targetOf, waiting } from "./who";

export function ReviewsButton({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const panel = useReviewsPanel();
  const count = waiting(page);
  return (
    <Button
      variant="ring"
      size="pill-sm"
      onClick={() => {
        panel.show();
      }}
    >
      <Glasses aria-hidden />
      {t("explore.reviewers.button")}
      {count > 0 && (
        <span className="rounded-full bg-[#c2410c] px-1.5 text-[11px] font-semibold text-white">
          {count}
        </span>
      )}
    </Button>
  );
}

export function ReviewsPanel({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const panel = useReviewsPanel();
  const id = page.exploration.id;
  // Opened, its raised hands go down.
  const reviews = page.reviews;
  useEffect(() => {
    if (!panel.open) return;
    for (const one of reviews)
      if (!one.seen)
        void post("/api/kobble/explorations/review/seen", {
          id,
          review: one.id,
        });
  }, [panel.open, id, reviews]);
  useEffect(() => {
    if (panel.focus)
      document
        .getElementById(`review-${panel.focus}`)
        ?.scrollIntoView({ block: "start" });
  }, [panel.focus]);
  if (!panel.open) return null;
  return (
    <aside
      aria-label={t("explore.reviewers.button")}
      className="absolute inset-y-0 right-0 z-30 flex w-[26rem] max-w-full flex-col border-l border-border bg-card shadow-card"
    >
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-[16px] font-semibold">
            {t("explore.reviewers.button")}
          </h2>
          <p className="text-[12.5px] text-muted-foreground">
            {t("explore.reviewers.panelAbout")}
          </p>
        </div>
        <button
          type="button"
          aria-label={t("explore.reviewers.close")}
          onClick={panel.close}
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <PanelControls page={page} />
        {page.reviews.length === 0 && (
          <p className="text-[13px] text-muted-foreground">
            {t("explore.reviewers.none")}
          </p>
        )}
        {page.rounds.toReversed().map((round) => (
          <RoundCard key={round.id} page={page} round={round} />
        ))}
        {page.reviews
          .filter((review) => !review.round)
          .toReversed()
          .map((review) => (
            <ReviewCard
              key={review.id}
              page={page}
              review={review}
              focused={panel.focus === review.id}
            />
          ))}
        <HouseRulesList rules={page.rules} />
      </div>
    </aside>
  );
}

function ReviewCard({
  page,
  review,
  focused,
}: Readonly<{ page: ExplorationPage; review: Review; focused: boolean }>) {
  const t = useTranslation().t;
  const name = t(`explore.reviewers.name.${review.by}`);
  const target =
    targetOf(page, review.on) ?? t("explore.reviewers.wholeBoardIn");
  return (
    <article
      id={`review-${review.id}`}
      className={cn(
        "mb-3 rounded-2xl border border-border px-3.5 py-3",
        focused && "border-foreground",
      )}
    >
      <header className="flex items-center gap-2">
        <KoboldHead
          size={28}
          hat={SEATS[review.by].hat}
          color={SEATS[review.by].color}
        />
        <div className="min-w-0 flex-1">
          <p
            className="text-[13px] font-semibold"
            style={{ color: SEATS[review.by].color }}
          >
            {name}
          </p>
          <p className="truncate text-[11.5px] text-muted-foreground">
            {t(`explore.reviewers.called.${review.called}`, { target })}
            {review.asked ? ` · “${review.asked}”` : ""}
          </p>
        </div>
      </header>
      <ReviewBody page={page} review={review} />
    </article>
  );
}

function ReviewBody({
  page,
  review,
}: Readonly<{ page: ExplorationPage; review: Review }>) {
  const t = useTranslation().t;
  const id = page.exploration.id;
  switch (review.status) {
    case "looking":
      return (
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          {review.doing ?? t("explore.reviewers.looking")}
        </p>
      );
    case "asking":
      return (
        <div className="mt-2 text-[13px]">
          <p className="font-medium">{review.question}</p>
          <AnswerForm exploration={id} review={review.id} />
        </div>
      );
    case "failed":
      return (
        <div className="mt-2 text-[12.5px]">
          <p className="text-destructive">{review.problem}</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-1.5"
            onClick={() =>
              callOver(page, review.by, review.on, review.asked ?? "")
            }
          >
            {t("explore.reviewers.again")}
          </Button>
        </div>
      );
    case "done":
      return (
        <>
          {review.answer && (
            <p className="mt-2 text-[12px] text-muted-foreground">
              {review.question} ·{" "}
              {t("explore.reviewers.youSaid", { answer: review.answer })}
            </p>
          )}
          {review.said && <p className="mt-2 text-[13px]">{review.said}</p>}
          {review.notes.length === 0 && (
            <p className="mt-2 text-[12.5px] text-muted-foreground">
              {t("explore.reviewers.nothing")}
            </p>
          )}
          <ul className="mt-1">
            {review.notes.map((note) => (
              <ReviewNote
                key={note.n}
                exploration={id}
                review={review}
                note={note}
                about={targetOf(page, note.on)}
              />
            ))}
          </ul>
        </>
      );
  }
}

function AnswerForm({
  exploration,
  review,
}: Readonly<{ exploration: string; review: string }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <>
      <form
        className="mt-2 flex gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          const field = new FormData(event.currentTarget).get("answer");
          const text = typeof field === "string" ? field.trim() : "";
          if (text)
            post("/api/kobble/explorations/review/answer", {
              id: exploration,
              review,
              text,
            }).catch((error: unknown) => {
              setProblem(messageOf(error));
            });
        }}
      >
        <input
          name="answer"
          placeholder={t("explore.reviewers.yourAnswer")}
          className="min-w-0 flex-1 rounded-lg border border-border px-2 py-1 text-[12.5px] outline-none focus:border-ring"
        />
        <Button size="sm" type="submit">
          {t("explore.reviewers.answer")}
        </Button>
      </form>
      {problem && (
        <p className="mt-1 text-[12px] text-destructive">{problem}</p>
      )}
    </>
  );
}
