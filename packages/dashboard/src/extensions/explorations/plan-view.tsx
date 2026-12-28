// The plan as it stands, one text in three parts, written by Doodle while the
// team talks. A person can write in it themselves; a picture in it points at a
// card on the board and shows what it shows (plan-picture.tsx). Copy for
// GitHub sit on top; the part for Bolt is folded.

import { Check, Copy, Pencil } from "lucide-react";
import { Fragment, use, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { useBoardDo } from "./board/frame";
import { BoardProblem } from "./board/board-problem";
import { askExpert } from "./expert/ask-expert";
import { PlanPicture } from "./plan-picture";
import { planBlocks } from "./plan-about.ts";
import { PlanParagraph } from "./plan-paragraph";
import { piecesOf } from "./plan-pieces.ts";
import { useShowOnBoard } from "./show-on-board";

export function PlanView({
  page,
  onShowCard,
  onAbout,
}: Readonly<{
  page: ExplorationPage;
  onShowCard?: () => void;
  onAbout?: (about: string) => void;
}>) {
  const t = useTranslation().t;
  const { exploration, plan } = page;
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const act = useBoardDo(exploration.id);
  const save = (text: string) => {
    setSaving(true);
    void act("plan", { text }).then(() => {
      setSaving(false);
      setDraft(null);
    });
  };
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-card">
      <PlanBar
        page={page}
        editing={draft !== null}
        saving={saving}
        onEdit={() => {
          setDraft(plan);
        }}
        onCancel={() => {
          setDraft(null);
        }}
        onSave={() => {
          if (draft !== null) save(draft);
        }}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <article className="mx-auto grid w-full max-w-[720px] content-start gap-5 px-4 py-6 sm:px-8">
          <h2 className="text-[22px] font-semibold tracking-tight">
            {exploration.title}
          </h2>
          {draft === null ? (
            <PlanText page={page} onShowCard={onShowCard} onAbout={onAbout} />
          ) : (
            <Textarea
              value={draft}
              aria-label={t("explore.card.editLabel")}
              className="min-h-[50vh] text-[13.5px]"
              onChange={(event) => {
                setDraft(event.target.value);
              }}
            />
          )}
        </article>
      </div>
    </div>
  );
}

function PlanText({
  page,
  onShowCard,
  onAbout,
}: Readonly<{
  page: ExplorationPage;
  onShowCard?: () => void;
  onAbout?: (about: string) => void;
}>) {
  const t = useTranslation().t;
  const show = useShowOnBoard();
  const say = use(BoardProblem);
  const ask = (about: string) => {
    say(null);
    askExpert(page.exploration.id, {
      words: t("expert.askAbout", { title: about }),
      title: about.length > 60 ? `${about.slice(0, 60)}…` : about,
    }).catch((error: unknown) => {
      say(messageOf(error));
    });
  };
  if (!page.plan.trim())
    return (
      <p className="text-[13.5px] text-muted-foreground">
        {page.exploration.status === "exploring"
          ? t("explore.card.empty")
          : t("explore.card.emptySent")}
      </p>
    );
  return (
    <div className="grid gap-3 text-[14px]">
      {piecesOf(page.plan).map((piece, at) => {
        if (piece.kind === "text")
          return (
            <Fragment key={at}>
              {planBlocks(piece.text).map((block, one) => (
                <PlanParagraph
                  key={one}
                  block={block}
                  onAbout={
                    page.exploration.status === "exploring"
                      ? onAbout
                      : undefined
                  }
                  onAsk={
                    page.exploration.status === "exploring" ? ask : undefined
                  }
                />
              ))}
            </Fragment>
          );
        if (piece.kind === "card")
          return (
            <PlanPicture
              key={at}
              page={page}
              card={piece.card}
              caption={piece.caption}
              onShow={() => {
                show(piece.card);
                onShowCard?.();
              }}
            />
          );
        return (
          <details key={at} className="rounded-lg bg-muted px-3 py-2">
            <summary className="cursor-pointer text-[13px] font-medium">
              {t("explore.card.forBolt")}
            </summary>
            <div className="pt-2">
              <Markdown text={piece.text} />
            </div>
          </details>
        );
      })}
    </div>
  );
}

function PlanBar({
  page,
  editing,
  saving,
  onEdit,
  onCancel,
  onSave,
}: Readonly<{
  page: ExplorationPage;
  editing: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
}>) {
  const t = useTranslation().t;
  const [copied, setCopied] = useState(false);
  const { spec, exploration } = page;
  const open = exploration.status === "exploring";
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-line-soft px-4 py-2.5">
      <span className="ml-auto flex flex-wrap gap-2">
        {editing ? (
          <>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              {t("explore.card.cancel")}
            </Button>
            <Button size="sm" busy={saving} onClick={onSave}>
              <Check aria-hidden />
              {t("explore.card.save")}
            </Button>
          </>
        ) : (
          <>
            {spec && (
              <Button
                variant="ring"
                size="sm"
                onClick={() =>
                  navigator.clipboard.writeText(spec).then(() => {
                    setCopied(true);
                  })
                }
              >
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                {copied ? t("explore.card.copied") : t("explore.card.copy")}
              </Button>
            )}
            {open && (
              <Button variant="ring" size="sm" onClick={onEdit}>
                <Pencil aria-hidden />
                {t("explore.card.edit")}
              </Button>
            )}
          </>
        )}
      </span>
    </div>
  );
}
