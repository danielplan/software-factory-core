// Stuck: the cards the builder got stuck on (a question, checks still red
// after three tries, a build it could not finish), above the board, beside
// "Waiting for you". They wait in the board's Backlog, apart from the new
// ideas there. Each says why in one plain line and for how long. The way on
// is helping the builder: answer it or give it a hint (its suggested answers,
// when it asked, are quick picks that send at once) or write one and send. The reply goes into the card's
// conversation, and the card goes to To do, where it says "Your hint is with
// the builder". Or ask Sprocket about it first: its conversation opens about
// the card (with the question typed here), it looks at the card and its
// branch, and sends the answer on once agreed.

import {
  type LucideIcon,
  ArrowUpRight,
  CircleAlert,
  MessageCircleQuestion,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { FIELD_AREA } from "@/lib/field-style";
import { askSupport } from "@/lib/ask-support";
import { cn } from "@/lib/utils";

import {
  isQuestion,
  kindOf,
  reasonOf,
  saidOf,
  type Stuck,
  type StuckKind,
  stuckFor,
  tallyOf,
} from "@/lib/stuck-view";

import { IconAction, StuckFoot } from "./stuck-close";
import { FinishLines, KIND, KindChip } from "./stuck-kind";
import { QuickPicks } from "./stuck-picks";

export const STUCK_COLOUR = "#d9534f";

export function StuckList({ stuck }: Readonly<{ stuck: Stuck[] }>) {
  const t = useTranslation().t;
  // Sent ones leave the list at once; the board's next reading has them in
  // To do.
  const [sent, setSent] = useState<number[]>([]);
  const shown = stuck.filter((one) => !sent.includes(one.number));
  if (shown.length === 0) return null;
  const now = new Date();
  const title = t("builder.stuck.title");
  return (
    <section
      aria-label={title}
      className="grid gap-3 rounded-xl border px-4 py-3.5"
      style={{
        backgroundColor: `color-mix(in srgb, ${STUCK_COLOUR} 5%, #fafafa)`,
        borderColor: `color-mix(in srgb, ${STUCK_COLOUR} 22%, #e6e6ea)`,
      }}
    >
      <div>
        <h2 className="flex items-center gap-2 text-[13px] font-semibold">
          <CircleAlert
            aria-hidden
            className="size-[15px]"
            style={{ color: STUCK_COLOUR }}
          />
          <span style={{ color: STUCK_COLOUR }}>{title}</span>
        </h2>
        <Tally shown={shown} />
      </div>
      <div className="grid items-stretch gap-2 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((one) => (
          <StuckCard
            key={one.number}
            one={one}
            now={now}
            onSent={() => {
              setSent((was) => [...was, one.number]);
            }}
          />
        ))}
      </div>
    </section>
  );
}

// How many cards the builder could not finish, how many ask the owner, and
// how many only wait to be continued.
function Tally({ shown }: Readonly<{ shown: Stuck[] }>) {
  const t = useTranslation().t;
  const { unfinished, paused, asking } = tallyOf(shown);
  const parts = [
    asking > 0 && t("builder.stuck.askingCount", { count: asking }),
    unfinished > 0 && t("builder.stuck.count", { count: unfinished }),
    paused > 0 && t("builder.stuck.pausedCount", { count: paused }),
  ].filter(Boolean);
  return <p className="text-xs text-muted-foreground">{parts.join(", ")}</p>;
}

// One stuck card, all the same height: number and how long on top, title,
// why; then the builder's suggested answers (a click sends one), the box, and
// at the foot Send on the left and small icon buttons on the right.
// The card's number, linked to the card, and how long it has been stuck.
function StuckHead({
  one,
  now,
  kind,
}: Readonly<{ one: Stuck; now: Date; kind: StuckKind }>) {
  const t = useTranslation().t;
  return (
    <p className="flex w-full items-center gap-2 text-xs text-muted-foreground">
      <a
        href={one.url}
        target="_blank"
        rel="noreferrer"
        title={t("builder.stuck.seeCard")}
        className="inline-flex items-center gap-0.5 hover:text-foreground"
      >
        #{one.number}
        <ArrowUpRight aria-hidden className="size-3" />
      </a>
      <KindChip kind={kind} />
      <span
        className="ml-auto font-medium"
        style={{ color: KIND[kind].colour }}
      >
        {stuckFor(one.since, now, t)}
      </span>
    </p>
  );
}

// Sending an answer to the card: the key of the suggested answer on its way
// (none for words written in the box), and what went wrong.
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

function StuckCard({
  one,
  now,
  onSent,
}: Readonly<{ one: Stuck; now: Date; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const [hint, write] = useState("");
  const { sending, problem, send } = useSend(one.number, onSent);
  const said = hint.trim();
  const kind = kindOf(one);
  const { colour, move, button, ButtonIcon } = KIND[kind];
  // Only an answer needs words. Paused (out of sessions, not stuck on
  // anything) needs only Continue, a hint optional beside it; a factory
  // problem only Retry, once it is fixed.
  const sent = said || (isQuestion(kind) ? "" : t("builder.stuck.carryOn"));
  return (
    <article
      data-kind={kind}
      className="flex h-full flex-col gap-1.5 rounded-lg border border-l-4 border-border bg-card px-3 py-2.5 motion-safe:animate-rise"
      style={{ borderLeftColor: colour }}
    >
      <StuckHead one={one} now={now} kind={kind} />
      <p className="text-[13px] leading-[1.35]">{one.title}</p>
      <Reason one={one} kind={kind} />
      <FinishLines one={one} kind={kind} />
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {t("builder.stuck.moveTitle")}
        <span className="ml-1.5 font-normal normal-case tracking-normal">
          {t(one.heldIn ? "builder.stuck.moveByHand" : move)}
        </span>
      </p>
      {one.ask && one.ask.answers.length > 0 && (
        <QuickPicks
          ask={one.ask}
          sending={sending?.key ?? null}
          // A suggested answer goes at once, as the answer.
          onPick={(key, answer) => {
            send(answer, key);
          }}
        />
      )}
      <HintBox one={one} kind={kind} value={hint} onChange={write} />
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      <StuckFoot
        one={one}
        onDone={onSent}
        lead={
          <SendButton
            icon={ButtonIcon}
            label={t(button)}
            sending={sending !== null}
            disabled={!sent}
            onClick={() => {
              send(sent, null);
            }}
          />
        }
        ask={<AskSprocket one={one} said={said} empty={write} />}
      />
    </article>
  );
}

// The hint box, with an example in it; none on a factory problem, which
// only waits for Retry.
function HintBox({
  one,
  kind,
  value,
  onChange,
}: Readonly<{
  one: Stuck;
  kind: StuckKind;
  value: string;
  onChange: (text: string) => void;
}>) {
  const t = useTranslation().t;
  const { hint } = KIND[kind];
  if (hint === null) return null;
  return (
    <textarea
      aria-label={t("builder.stuck.answerOn", { n: one.number })}
      placeholder={t(hint)}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      rows={2}
      className={cn(FIELD_AREA, "mt-1 resize-y text-xs")}
    />
  );
}

// Send (or Continue, for a card that only ran out of sessions): it spins
// while the answer goes.
function SendButton({
  icon: Icon,
  label,
  sending,
  disabled,
  onClick,
}: Readonly<{
  icon: LucideIcon;
  label: string;
  sending: boolean;
  disabled: boolean;
  onClick: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <Button
      size="pill-sm"
      busy={sending}
      disabled={disabled || sending}
      onClick={onClick}
    >
      {!sending && <Icon aria-hidden className="size-3.5" />}
      {sending ? t("builder.stuck.sending") : label}
    </Button>
  );
}

// Why it is stuck, in one plain line, in neutral words; a question with no
// ready answers is shown whole, with its paragraphs.
function Reason({ one, kind }: Readonly<{ one: Stuck; kind: StuckKind }>) {
  const t = useTranslation().t;
  return (
    <div className="text-xs leading-snug break-words text-muted-foreground">
      <Markdown
        text={
          one.note === "setup-failed" && !one.finish
            ? saidOf(one.text)
            : reasonOf(one, t)
        }
        inline={kind !== "needs-answer"}
      />
    </div>
  );
}

// Sprocket's conversation about the card, with what is typed in the box as
// the question; the box empties.
function AskSprocket({
  one,
  said,
  empty,
}: Readonly<{ one: Stuck; said: string; empty: (text: string) => void }>) {
  const t = useTranslation().t;
  return (
    <IconAction
      label={t("builder.stuck.ask")}
      onClick={() => {
        askSupport(
          t("builder.stuck.askAbout", {
            n: one.number,
            title: one.title,
            question: said,
            context: said ? "asked" : undefined,
          }),
        );
        empty("");
      }}
    >
      <MessageCircleQuestion aria-hidden />
    </IconAction>
  );
}
