// Look at everything: the button that has the UI, product and tech experts
// look at the whole board at once, the switch that lets them speak up on
// their own (or only when asked), and each panel look as one short list:
// at most three points, the most important first, each tagged with the
// expert it comes from (and the others who said the same). Every note of
// the look stays one click away.

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import { ReviewNote } from "./review-note";
import { type Review, SEATS, targetOf } from "./who";

type Round = ExplorationPage["rounds"][number];

export function PanelControls({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  const id = page.exploration.id;
  const looking = page.reviews.some((one) => one.status === "looking");
  return (
    <div className="mb-4 rounded-2xl bg-muted/60 px-3.5 py-3">
      <Button
        size="sm"
        className="w-full"
        disabled={looking}
        onClick={() => {
          setProblem(null);
          post("/api/kobble/explorations/review/panel", { id }).catch(
            (error: unknown) => {
              setProblem(messageOf(error));
            },
          );
        }}
      >
        <Sparkles aria-hidden />
        {t(
          looking
            ? "explore.reviewers.panel.busy"
            : "explore.reviewers.panel.look",
        )}
      </Button>
      <p className="mt-1.5 text-[12px] text-muted-foreground">
        {t("explore.reviewers.panel.about")}
      </p>
      <label className="mt-3 flex items-start gap-2.5 text-[12.5px]">
        <Switch
          checked={page.speakUp}
          className="mt-0.5"
          onCheckedChange={(on) => {
            post("/api/kobble/explorations/review/speak-up", { on }).catch(
              (error: unknown) => {
                setProblem(messageOf(error));
              },
            );
          }}
        />
        <span>
          <span className="font-medium">
            {t("explore.reviewers.panel.speakUp")}
          </span>
          <span className="block text-muted-foreground">
            {t(
              page.speakUp
                ? "explore.reviewers.panel.speakUpOn"
                : "explore.reviewers.panel.speakUpOff",
            )}
          </span>
        </span>
      </label>
      {problem && (
        <p className="mt-1.5 text-[12px] text-destructive">{problem}</p>
      )}
    </div>
  );
}

export function RoundCard({
  page,
  round,
}: Readonly<{ page: ExplorationPage; round: Round }>) {
  const t = useTranslation().t;
  const looks = page.reviews.filter((one) => one.round === round.id);
  return (
    <article className="mb-3 rounded-2xl border border-border px-3.5 py-3">
      <p className="text-[13px] font-semibold">
        {t("explore.reviewers.panel.title")}
      </p>
      <p className="text-[11.5px] text-muted-foreground">
        {t(`explore.reviewers.panel.called.${round.called}`)}
      </p>
      {round.status === "looking" ? (
        <Looking looks={looks} />
      ) : (
        <ShortList page={page} round={round} looks={looks} />
      )}
    </article>
  );
}

function Looking({ looks }: Readonly<{ looks: Review[] }>) {
  const t = useTranslation().t;
  return (
    <ul className="mt-2 space-y-1 text-[12.5px]">
      {looks.map((look) => (
        <li key={look.id} className="flex gap-2">
          <span className="font-medium" style={{ color: SEATS[look.by].color }}>
            {t(`explore.reviewers.name.${look.by}`)}
          </span>
          <span className="min-w-0 truncate text-muted-foreground">
            {look.status === "looking"
              ? (look.doing ?? t("explore.reviewers.looking"))
              : t("explore.reviewers.panel.ready")}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ShortList({
  page,
  round,
  looks,
}: Readonly<{ page: ExplorationPage; round: Round; looks: Review[] }>) {
  const t = useTranslation().t;
  const [all, setAll] = useState(false);
  const noteOf = (ref: { review: string; n: number }) => {
    const review = looks.find((one) => one.id === ref.review);
    const note = review?.notes.find((one) => one.n === ref.n);
    return review && note ? { review, note } : null;
  };
  const count = looks.reduce((sum, one) => sum + one.notes.length, 0);
  return (
    <>
      {round.said && <p className="mt-2 text-[13px]">{round.said}</p>}
      {round.points.length === 0 && (
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          {t("explore.reviewers.panel.nothing")}
        </p>
      )}
      <ul className="mt-1">
        {round.points.map((point, at) => {
          const found = noteOf(point);
          if (!found) return null;
          const also = point.also.flatMap((ref) => {
            const one = noteOf(ref);
            return one ? [t(`explore.reviewers.name.${one.review.by}`)] : [];
          });
          return (
            <ReviewNote
              key={`${point.review}#${String(point.n)}`}
              exploration={page.exploration.id}
              review={found.review}
              note={found.note}
              about={targetOf(page, found.note.on)}
              area={t(`explore.reviewers.name.${found.review.by}`)}
              also={also}
              number={at + 1}
            />
          );
        })}
      </ul>
      {count > round.points.length && (
        <Button
          size="sm"
          variant="ghost"
          className="mt-1 px-0 text-[12px]"
          onClick={() => {
            setAll(!all);
          }}
        >
          {t(
            all
              ? "explore.reviewers.panel.fewer"
              : "explore.reviewers.panel.all",
            {
              count,
            },
          )}
        </Button>
      )}
      {all &&
        looks.map((look) => (
          <ul key={look.id} className="mt-1">
            {look.notes.map((note) => (
              <ReviewNote
                key={note.n}
                exploration={page.exploration.id}
                review={look}
                note={note}
                about={targetOf(page, note.on)}
                area={t(`explore.reviewers.name.${look.by}`)}
              />
            ))}
          </ul>
        ))}
    </>
  );
}
