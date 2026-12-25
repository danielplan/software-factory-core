// What a stuck card asks, in a small popup: the question, why in a sentence
// or two (the rest behind Read more), the ready answers (a tap sends one), a
// line for one's own words, and Ask Sprocket and Close card.

import type { TFunction } from "i18next";
import { Send, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { askSupport } from "@/lib/ask-support";
import { FIELD_AREA } from "@/lib/field-style";
import {
  kindOf,
  reasonOf,
  reported,
  saidOf,
  type Stuck,
  type StuckKind,
} from "@/lib/stuck-view";
import { cn } from "@/lib/utils";

import { CloseCard } from "./stuck-close-card";
import { KindChip } from "./stuck-kind";

export function StuckPopup({
  one,
  onClose,
  onSent,
}: Readonly<{ one: Stuck; onClose: () => void; onSent: () => void }>) {
  const t = useTranslation().t;
  const kind = kindOf(one);
  const question = one.ask?.question ?? reasonOf(one, t);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto rounded-[20px] p-5 sm:max-w-[460px]"
      >
        <div className="flex items-center gap-2">
          <KindChip kind={kind} />
          <a
            href={one.url}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            #{one.number}
          </a>
          <button
            type="button"
            aria-label={t("builder.stuck.shut")}
            onClick={onClose}
            className="ml-auto grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-ground"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <DialogTitle className="text-[15px] leading-snug font-semibold break-words">
          <Markdown text={question} inline />
        </DialogTitle>
        <Why one={one} />
        <Answering one={one} kind={kind} onSent={onSent} />
      </DialogContent>
    </Dialog>
  );
}

// The sentence or two under the question, and what is behind Read more: the
// rest of what was asked, or what an older card said of its stop.
function Why({ one }: Readonly<{ one: Stuck }>) {
  const t = useTranslation().t;
  const more = moreOf(one, t);
  const where = one.ask?.where;
  return (
    <div className="grid gap-2 text-[13px] break-words text-muted-foreground">
      {where && <Markdown text={where} />}
      {one.heldIn && (
        <p>{t("builder.why.byHand", { folder: one.heldIn.folder })}</p>
      )}
      {reported(one) && <p>{t("builder.stuck.reported")}</p>}
      {more && (
        <details>
          <summary className="cursor-pointer font-medium hover:text-foreground">
            {t("builder.stuck.readMore")}
          </summary>
          <div className="pt-1.5">
            <Markdown text={more} />
          </div>
        </details>
      )}
    </div>
  );
}

// What an older card's finish said, a line each.
function finishLines(finish: Stuck["finish"], t: TFunction): string[] {
  const line = (label: string, text: string) =>
    text ? `**${label}** ${text}` : "";
  switch (finish?.result) {
    case "factory_problem":
      return [line(t("builder.stuck.tried"), finish.tried)];
    case "needs_you":
      return [
        line(t("builder.stuck.whyCannot"), finish.why),
        line(t("builder.stuck.finished"), finish.finished),
      ];
    case "gave_up":
      return [
        line(t("builder.stuck.done"), finish.done),
        line(t("builder.stuck.missing"), finish.missing),
      ];
    default:
      return [];
  }
}

function moreOf(one: Stuck, t: TFunction): string {
  if (one.ask?.more) return one.ask.more;
  const said = finishLines(one.finish, t).filter(Boolean).join("\n\n");
  if (said || one.ask) return said;
  return saidOf(one.text) === reasonOf(one, t) ? "" : one.text;
}

// Sending an answer: the key of the ready one on its way (none for words).
function useSend(number: number, onSent: () => void) {
  const [sending, setSending] = useState<{ key: string | null } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const send = (text: string, key: string | null) => {
    setSending({ key });
    setProblem(null);
    post("/api/work/answer", { number, text }).then(
      onSent,
      (error: unknown) => {
        setSending(null);
        setProblem(messageOf(error));
      },
    );
  };
  return { sending, problem, send };
}

// The ready answers, and whether the card goes on without a word: one that
// only ran out of sessions, or could not finish and offers no answer.
function choicesOf(one: Stuck, kind: StuckKind) {
  const answers = one.ask?.answers ?? [];
  const goOn = answers.length === 0 && (kind === "sessions" || kind === "cant");
  return { answers, goOn };
}

function Answering({
  one,
  kind,
  onSent,
}: Readonly<{ one: Stuck; kind: StuckKind; onSent: () => void }>) {
  const t = useTranslation().t;
  const [own, write] = useState("");
  const { sending, problem, send } = useSend(one.number, onSent);
  const words = own.trim();
  const { answers, goOn } = choicesOf(one, kind);
  const sent = words || (goOn ? t("builder.stuck.carryOn") : "");
  return (
    <>
      {answers.length > 0 && (
        <Answers
          ask={one.ask}
          sending={sending?.key ?? null}
          busy={sending !== null}
          onPick={send}
        />
      )}
      <OwnWords n={one.number} value={own} onWrite={write} />
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="pill-sm"
          busy={sending !== null && sending.key === null}
          disabled={!sent || sending !== null}
          onClick={() => {
            send(sent, null);
          }}
        >
          <Send aria-hidden />
          {t(goOn && !words ? "builder.stuck.goOn" : "builder.stuck.send")}
        </Button>
        <span className="ml-auto flex flex-wrap items-center gap-1">
          <AskSprocket one={one} said={words} />
          <CloseCard one={one} onDone={onSent} />
        </span>
      </div>
    </>
  );
}

function OwnWords({
  n,
  value,
  onWrite,
}: Readonly<{
  n: number;
  value: string;
  onWrite: (value: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <textarea
      aria-label={t("builder.stuck.answerOn", { n })}
      placeholder={t("builder.stuck.own")}
      value={value}
      onChange={(event) => {
        onWrite(event.target.value);
      }}
      rows={1}
      className={cn(FIELD_AREA, "field-sizing-content resize-none text-[13px]")}
    />
  );
}

function Answers({
  ask,
  sending,
  busy,
  onPick,
}: Readonly<{
  ask: Stuck["ask"];
  sending: string | null;
  busy: boolean;
  onPick: (text: string, key: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div
      role="group"
      aria-label={t("builder.stuck.pick")}
      aria-busy={busy}
      className="grid gap-1.5"
    >
      {ask?.answers.map((pick) => {
        const suggested = ask.suggested === pick.key;
        return (
          <button
            key={pick.key}
            type="button"
            disabled={busy}
            onClick={() => {
              onPick(pick.answer, pick.key);
            }}
            className={cn(
              "flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-[13px] transition-opacity hover:border-foreground/30",
              suggested ? "border-blue/40 bg-blue/[0.06]" : "border-border",
              busy && sending !== pick.key && "opacity-50",
            )}
          >
            <span className="grid flex-1 gap-0.5">
              <span className="font-medium">
                <Markdown text={pick.answer} inline />
              </span>
              {pick.means && (
                <span className="text-xs text-muted-foreground">
                  <Markdown text={pick.means} inline />
                </span>
              )}
            </span>
            {suggested && (
              <span className="rounded-full bg-blue/10 px-1.5 py-0.5 text-[11px] font-medium text-blue">
                {t("builder.stuck.suggested")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Sprocket's conversation about the card, with what is typed as the question.
function AskSprocket({ one, said }: Readonly<{ one: Stuck; said: string }>) {
  const t = useTranslation().t;
  return (
    <Button
      size="pill-sm"
      variant="ghost"
      onClick={() => {
        askSupport(
          t("builder.stuck.askAbout", {
            n: one.number,
            title: one.title,
            question: said,
            context: said ? "asked" : undefined,
          }),
        );
      }}
    >
      <KoboldHead size={16} />
      {t("builder.stuck.ask")}
    </Button>
  );
}
