// What a stuck card asks, in a small popup: the question, why in a sentence
// or two (the rest behind Read more), the ready answers (a tap sends one), a
// line for one's own words, and Ask Sprocket and Close card.

import { SuggestedBadge, suggestedFrame } from "@/components/suggested";
import type { TFunction } from "i18next";
import { Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { FIELD_AREA } from "@/lib/field-style";
import {
  heldForKobble,
  kindOf,
  reasonOf,
  reported,
  saidOf,
  shownAsk,
  type Stuck,
  type StuckKind,
} from "@/lib/stuck-view";
import { cn } from "@/lib/utils";

import { CloseCard } from "./stuck-close-card";
import { StuckAsk } from "./stuck-ask";
import { StuckHalt } from "./stuck-halt";
import { StuckKobbles } from "./stuck-kobbles";
import { useSend } from "./use-send";
import { CardDetails, TurnWindow } from "./turn-window";

export function StuckPopup({
  one,
  onClose,
  onSent,
}: Readonly<{ one: Stuck; onClose: () => void; onSent: () => void }>) {
  const t = useTranslation().t;
  if (one.halt)
    return (
      <StuckHalt one={one} halt={one.halt} onClose={onClose} onSent={onSent} />
    );
  return (
    <Answering
      one={one}
      question={one.ask?.question ?? reasonOf(one, t)}
      onClose={onClose}
      onSent={onSent}
    />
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

// The ready answers, and whether the card goes on without a word: one that
// only ran out of sessions, could not finish and offers no answer, or is
// held as Kobble's.
function choicesOf(one: Stuck, kind: StuckKind) {
  const answers = one.ask?.answers ?? [];
  const goOn =
    answers.length === 0 &&
    (kind === "sessions" || kind === "cant" || kind === "kobbles");
  return { answers, goOn };
}

// A held card was never started: nothing to carry on.
const onwardOf = (kind: StuckKind) =>
  kind === "kobbles" ? "builder.stuck.anyway" : "builder.stuck.carryOn";

function Answering({
  one,
  question,
  onClose,
  onSent,
}: Readonly<{
  one: Stuck;
  question: string;
  onClose: () => void;
  onSent: () => void;
}>) {
  const t = useTranslation().t;
  const [own, write] = useState("");
  const { sending, problem, send } = useSend(one.number, onSent);
  const words = own.trim();
  const kind = kindOf(one);
  const held = heldForKobble(one);
  const { answers, goOn } = choicesOf(one, kind);
  const sent = words || (goOn ? t(onwardOf(kind)) : "");
  return (
    <TurnWindow
      number={one.number}
      title={one.title}
      headline={<Markdown text={question} inline />}
      onClose={onClose}
      foot={
        <>
          <CardDetails number={one.number} onClose={onClose} />
          <StuckAsk one={one} said={words} onAsked={onClose} />
          <CloseCard one={one} onDone={onSent} />
          <Button
            className="ml-auto"
            busy={sending !== null && sending.key === null}
            disabled={!sent || sending !== null}
            onClick={() => {
              send(sent, null);
            }}
          >
            <Send aria-hidden />
            {t(goOn && !words ? "builder.stuck.goOn" : "builder.stuck.send")}
          </Button>
        </>
      }
    >
      {held ? <StuckKobbles held={held} /> : <Why one={one} />}
      {answers.length > 0 && (
        <Answers
          ask={shownAsk(one.ask, t)}
          sending={sending?.key ?? null}
          busy={sending !== null}
          onPick={send}
        />
      )}
      <OwnWords n={one.number} value={own} onWrite={write} />
      {problem && <p className="text-xs text-destructive">{problem}</p>}
    </TurnWindow>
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
              "border-border",
              suggestedFrame(
                suggested,
                sending !== null && sending !== pick.key,
              ),
              busy && sending !== pick.key && "opacity-50",
            )}
          >
            <span className="grid flex-1 gap-0.5">
              <span className="font-medium">
                <Markdown text={pick.answer} inline />
                {suggested && <SuggestedBadge className="ml-1.5" />}
              </span>
              {pick.means && (
                <span className="text-xs text-muted-foreground">
                  <Markdown text={pick.means} inline />
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
