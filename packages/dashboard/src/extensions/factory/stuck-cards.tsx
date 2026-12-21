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
  ArrowRight,
  ArrowUpRight,
  Check,
  Pause,
  CircleAlert,
  CircleHelp,
  MessageCircleQuestion,
  Play,
  Send,
  Wrench,
  X,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { FIELD_AREA } from "@/lib/field-style";
import { askSupport } from "@/lib/ask-support";
import { cn } from "@/lib/utils";

import {
  kindOf,
  partsOf,
  reasonOf,
  type Stuck,
  type StuckKind,
  stuckFor,
} from "@/lib/stuck-view";

import { IconAction, StuckFoot } from "./stuck-close";
import { QuickPicks } from "./stuck-picks";

export const STUCK_COLOUR = "#d9534f";

// One colour and one icon for each kind of stop.
const KIND_COLOUR: Record<StuckKind, string> = {
  "needs-you": "var(--blue)",
  "factory-problem": "var(--type-feedback)",
  "could-not-finish": "var(--source-errors)",
  paused: "var(--muted-foreground)",
};
const KIND_ICON = {
  "needs-you": CircleHelp,
  "factory-problem": Wrench,
  "could-not-finish": X,
  paused: Pause,
} as const;

export function StuckList({
  stuck,
}: Readonly<{ stuck: Stuck[] }>) {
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
      <h2 className="flex items-center gap-2 text-[13px] font-semibold">
        <CircleAlert
          aria-hidden
          className="size-[15px]"
          style={{ color: STUCK_COLOUR }}
        />
        <span style={{ color: STUCK_COLOUR }}>{title}</span>
        <span className="text-xs font-normal text-muted-foreground">
          {t("builder.stuck.count", { count: shown.length })}
        </span>
      </h2>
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

// One stuck card, all the same height: number and how long on top, title,
// why; then the builder's suggested answers (a click sends one), the box, and
// at the foot Send on the left and small icon buttons on the right.
// The card's number, linked to the card, and how long it has been stuck.
function StuckHead({ one, now }: Readonly<{ one: Stuck; now: Date }>) {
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
      <span className="ml-auto font-medium" style={{ color: STUCK_COLOUR }}>
        {stuckFor(one.since, now, t)}
      </span>
    </p>
  );
}

function StuckCard({
  one,
  now,
  onSent,
}: Readonly<{ one: Stuck; now: Date; onSent: () => void }>) {
  const t = useTranslation().t;
  const [hint, write] = useState("");
  // Sending, and the key of the suggested answer on its way (none for words
  // written in the box).
  const [sending, setSending] = useState<{ key: string | null } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const said = hint.trim();
  const kind = kindOf(one);
  const colour = KIND_COLOUR[kind];
  const KindIcon = KIND_ICON[kind];
  // Out of sessions, not stuck on anything: Continue needs no words, a hint
  // goes with it when written.
  const carryOn = one.note === "out-of-sessions";
  const answering = kind === "needs-you";
  const hasBox = kind !== "factory-problem";
  const sent = answering ? said : said || t("builder.stuck.carryOn");
  const label = t(
    kind === "factory-problem"
      ? "builder.stuck.retry"
      : carryOn
        ? "builder.stuck.continue"
        : "builder.stuck.send",
  );
  const move =
    kind === "needs-you"
      ? "builder.stuck.moveNeedsYou"
      : kind === "factory-problem"
        ? "builder.stuck.moveFactory"
        : carryOn
          ? "builder.stuck.moveCarryOn"
          : "builder.stuck.moveGaveUp";
  const send = (text: string, key: string | null) => {
    setSending({ key });
    setProblem(null);
    post("/api/work/answer", { number: one.number, text }).then(
      onSent,
      (error: unknown) => {
        setSending(null);
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <article
      className="flex h-full flex-col gap-2 rounded-lg border border-l-4 border-border bg-card px-3 py-2.5 motion-safe:animate-rise"
      style={{ borderLeftColor: colour }}
    >
      <StuckHead one={one} now={now} />
      <div className="flex items-center gap-2">
        <span
          className="inline-flex h-6 flex-none items-center gap-1 rounded-full px-2.5 text-xs font-medium text-white"
          style={{ backgroundColor: colour }}
        >
          <KindIcon aria-hidden className="size-3.5" />
          {t(`builder.stuck.kind.${kind}`)}
        </span>
      </div>
      <p className="text-[13px] leading-[1.35] font-medium">{one.title}</p>
      <Why one={one} kind={kind} />
      <div className="grid gap-1.5 rounded-lg bg-wash px-2.5 py-2 text-wash-foreground">
        <p className="flex items-center gap-1.5 text-xs font-semibold">
          <ArrowRight aria-hidden className="size-3.5 flex-none" />
          <span>
            {t("builder.stuck.move")}: {t(move)}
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
        {hasBox && (
          <textarea
            aria-label={t("builder.stuck.answerOn", { n: one.number })}
            placeholder={
              answering
                ? t("builder.stuck.placeholder")
                : t("builder.stuck.hintIfAny")
            }
            value={hint}
            onChange={(event) => {
              write(event.target.value);
            }}
            rows={2}
            className={cn(FIELD_AREA, "resize-y bg-card text-xs text-foreground")}
          />
        )}
      </div>
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      <StuckFoot
        one={one}
        onDone={onSent}
        lead={
          <SendButton
            carryOn={!answering}
            label={label}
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

// Send (or Continue, for a card that only ran out of sessions): it spins
// while the answer goes.
function SendButton({
  carryOn,
  label,
  sending,
  disabled,
  onClick,
}: Readonly<{
  carryOn: boolean;
  label: string;
  sending: boolean;
  disabled: boolean;
  onClick: () => void;
}>) {
  const t = useTranslation().t;
  const Icon = carryOn ? Play : Send;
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

// One line of the explanation: a round icon, a bold label, the words.
function Row({
  icon,
  colour,
  label,
  children,
}: Readonly<{
  icon: ReactNode;
  colour: string;
  label: string;
  children: ReactNode;
}>) {
  return (
    <div className="flex items-start gap-2 text-xs leading-snug">
      <span
        className="mt-px grid size-[18px] flex-none place-items-center rounded-full text-white [&_svg]:size-2.5 [&_svg]:stroke-[3]"
        style={{ backgroundColor: colour }}
      >
        {icon}
      </span>
      <p>
        <b>{label}</b>
        <span className="text-muted-foreground"> · {children}</span>
      </p>
    </div>
  );
}

// What happened, in plain words and with a picture for each part, by kind.
function Why({ one, kind }: Readonly<{ one: Stuck; kind: StuckKind }>) {
  const t = useTranslation().t;
  const parts = partsOf(one.text);
  const green = "var(--source-app)";
  if (kind === "needs-you" && one.ask)
    return (
      <div className="grid gap-1.5">
        <Row
          icon={<CircleHelp />}
          colour={KIND_COLOUR[kind]}
          label={t("builder.stuck.stoppedAt")}
        >
          <b className="text-foreground">{one.ask.question}</b>
        </Row>
        {parts.lead && <Markdown text={parts.lead} inline />}
      </div>
    );
  if (kind === "factory-problem")
    return (
      <div className="grid gap-1.5">
        <Row
          icon={<X />}
          colour="var(--source-errors)"
          label={t("builder.stuck.whatBroke")}
        >
          {parts.lead}
        </Row>
        {parts.lines["What it tried"] && (
          <Row
            icon={<Wrench />}
            colour={KIND_COLOUR[kind]}
            label={t("builder.stuck.tried")}
          >
            {parts.lines["What it tried"]}
          </Row>
        )}
        {parts.lines["What it did instead"] && (
          <Row
            icon={<ArrowRight />}
            colour={KIND_COLOUR[kind]}
            label={t("builder.stuck.didInstead")}
          >
            {parts.lines["What it did instead"]}
          </Row>
        )}
      </div>
    );
  if (kind === "paused")
    return (
      <Row
        icon={<Pause />}
        colour={KIND_COLOUR[kind]}
        label={t("builder.stuck.kind.paused")}
      >
        {reasonOf(one, t)}
      </Row>
    );
  const done = parts.lines.Done;
  const missing = parts.lines.Missing;
  if (!done && !missing)
    return (
      <div className="flex items-start gap-1.5 text-xs leading-snug text-muted-foreground">
        <CircleAlert
          aria-hidden
          className="mt-px size-3.5 flex-none"
          style={{ color: STUCK_COLOUR }}
        />
        <Markdown text={reasonOf(one, t)} inline />
      </div>
    );
  return (
    <div className="grid gap-1.5">
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        <span className="flex-[3]" style={{ backgroundColor: green }} />
        <span className="flex-[2] bg-border" />
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-xs">
        <p className="rounded-md border border-border px-2 py-1.5">
          <b className="flex items-center gap-1" style={{ color: green }}>
            <Check aria-hidden className="size-3" />
            {t("builder.stuck.done")}
          </b>
          {done}
        </p>
        <p className="rounded-md border border-border px-2 py-1.5">
          <b
            className="flex items-center gap-1"
            style={{ color: "var(--source-errors)" }}
          >
            <X aria-hidden className="size-3" />
            {t("builder.stuck.missing")}
          </b>
          {missing}
        </p>
      </div>
      {parts.lines["Why it stopped"] && (
        <p className="text-xs leading-snug">
          <b>{t("builder.stuck.whyStopped")}</b>
          <span className="text-muted-foreground">
            {" "}
            · {parts.lines["Why it stopped"]}
          </span>
        </p>
      )}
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
