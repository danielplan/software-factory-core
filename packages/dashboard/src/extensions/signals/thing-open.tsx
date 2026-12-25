// A ticket opened in place: its text, "What people said (n)" with source and
// version, what Sieve proposes (merge, split or rename, each with Yes and No:
// nothing changes until the team says Yes), and the buttons: the way out, Do
// this next or Not now, Edit and Dismiss. Without the signals on this
// computer, the words are not there: only how many there are.

import { Check, Pencil, Play, Square, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { Markdown } from "@/components/markdown";
import { SourceIcon } from "@/components/page-bits";
import { issueWords } from "@/lib/signals-view";

import { BacklogFrom, PillButton } from "./sieve-bits";
import { MainButton } from "./main-button";
import { TicketEdit } from "./ticket-edit";
import { placeOf, voiceOf, whenOf } from "./thing-groups";
import { TryOutResult } from "./try-out-result";
import { tryOutButton } from "./try-out-words";
import type { ThingActing } from "./use-thing-act";

// What a row needs from the list it is in.
export type Around = {
  // It is in Next.
  next: boolean;
  topics: string[];
  onNext: (into: boolean) => void;
  onPlaceBefore: (ticket: string) => void;
  onStep: (step: -1 | 1) => void;
  onEdit: (title: string, detail: string, topic: string) => Promise<boolean>;
};

export function ThingOpen({
  group,
  signals,
  acting,
  around,
}: Readonly<{
  group: SortGroup;
  signals: SignalRow[];
  // The row's own (use-thing-act.ts), so one press at a time.
  acting: ThingActing;
  around: Around;
}>) {
  const t = useTranslation().t;
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <div className="px-4 pb-4 sm:pl-[58px]">
        <TicketEdit
          group={group}
          topics={around.topics}
          onSave={around.onEdit}
          onDone={() => {
            setEditing(false);
          }}
        />
      </div>
    );
  return (
    <div className="grid gap-2.5 px-4 pb-4 sm:pl-[58px]">
      <div className="text-[14px] leading-relaxed break-words">
        <Markdown text={group.detail || group.why} />
      </div>
      {group.ticket?.number != null && group.ticket.url && (
        <a
          href={group.ticket.url}
          target="_blank"
          rel="noreferrer"
          className="justify-self-start text-[12.5px] text-muted-foreground hover:underline"
        >
          {t("signals.sieve.board.number", { number: group.ticket.number })}
        </a>
      )}
      {group.card !== null && (
        <p className="m-0 text-[13px] text-muted-foreground">
          {t("signals.sieve.alreadyOn", { number: group.card })}
        </p>
      )}
      <Said group={group} signals={signals} />
      {group.type === "bug" && <TryOutResult group={group} acting={acting} />}
      <Proposals group={group} acting={acting} />
      <Foot
        group={group}
        acting={acting}
        around={around}
        onEdit={() => {
          setEditing(true);
        }}
      />
    </div>
  );
}

function Said({
  group,
  signals,
}: Readonly<{ group: SortGroup; signals: SignalRow[] }>) {
  const t = useTranslation().t;
  // A ticket from another computer: its signals are over there.
  if (group.signals.length === 0)
    return (
      <p className="m-0 text-[13px] text-muted-foreground">
        {t("signals.sieve.wordsElsewhere")}
      </p>
    );
  return (
    <details>
      <summary className="cursor-pointer py-1 text-[13.5px] font-medium">
        {t("signals.sieve.said", { count: group.signals.length })}
      </summary>
      <div className="mt-1 grid gap-2">
        {signals.map((signal) => (
          <Quote
            key={signal.id}
            signal={signal}
            fresh={group.fresh.includes(signal.id)}
          />
        ))}
        {signals.length === 0 && (
          <p className="m-0 text-[13px] text-muted-foreground">
            {t("signals.sieve.wordsElsewhere")}
          </p>
        )}
      </div>
    </details>
  );
}

function Proposals({
  group,
  acting,
}: Readonly<{ group: SortGroup; acting: ThingActing }>) {
  const t = useTranslation().t;
  const { busy, answer } = acting;
  return group.proposals.map((one) => (
    <div
      key={one.id}
      className="flex flex-wrap items-center gap-2.5 rounded-[12px] bg-wash px-[14px] py-2.5 text-[13.5px]"
    >
      <span className="min-w-0 flex-1">
        <b className="font-semibold">
          {t(`signals.sieve.proposal.${one.act}`, {
            title: one.title ?? "",
            count: one.signals.length,
          })}
        </b>{" "}
        <span className="text-muted-foreground">{one.why}</span>
      </span>
      <PillButton
        tone="grey"
        disabled={busy}
        onClick={() => {
          answer(one.id, true);
        }}
      >
        <Check aria-hidden className="size-3.5" />
        {t("signals.sieve.yes")}
      </PillButton>
      <PillButton
        tone="outline"
        disabled={busy}
        onClick={() => {
          answer(one.id, false);
        }}
      >
        <X aria-hidden className="size-3.5" />
        {t("signals.sieve.no")}
      </PillButton>
    </div>
  ));
}

function Foot({
  group,
  acting,
  around,
  onEdit,
}: Readonly<{
  group: SortGroup;
  acting: ThingActing;
  around: Around;
  onEdit: () => void;
}>) {
  const t = useTranslation().t;
  const { busy, doing, act } = acting;
  const tryOut = tryOutButton(group);
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      <MainButton
        group={group}
        doing={doing}
        disabled={busy}
        tone="blue"
        act={act}
      />
      <PillButton
        tone="outline"
        disabled={busy}
        onClick={() => {
          around.onNext(!around.next);
        }}
      >
        {around.next ? t("signals.sieve.notNow") : t("signals.sieve.doNext")}
      </PillButton>
      {group.way !== "open" && group.type === "bug" && (
        <PillButton
          tone="outline"
          disabled={busy}
          onClick={() => {
            act("explore");
          }}
        >
          {t("signals.sieve.explore")}
        </PillButton>
      )}
      {tryOut && (
        <PillButton
          tone="outline"
          disabled={busy}
          onClick={() => {
            act(tryOut.route);
          }}
        >
          {tryOut.words === "stop" ? (
            <Square aria-hidden className="size-3" />
          ) : (
            <Play aria-hidden className="size-3" />
          )}
          {t(`signals.sieve.tryOut.${tryOut.words}`)}
        </PillButton>
      )}
      <PillButton tone="outline" disabled={busy} onClick={onEdit}>
        <Pencil aria-hidden className="size-3.5" />
        {t("signals.sieve.edit")}
      </PillButton>
      <span className="flex-1" />
      <PillButton
        tone="outline"
        busy={doing === "dismiss"}
        disabled={busy}
        onClick={() => {
          act("dismiss");
        }}
      >
        {t("signals.sieve.menu.dismiss")}
      </PillButton>
    </div>
  );
}

function Quote({
  signal,
  fresh,
}: Readonly<{ signal: SignalRow; fresh: boolean }>) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex items-start gap-2.5 text-[13px]">
      <SourceIcon source={signal.source} size={22} />
      <p className="m-0 min-w-0 break-words">
        {issueWords(signal)?.title ?? signal.text}
        <span className="flex flex-wrap gap-x-3 text-[12px] text-muted-foreground">
          <span className="font-medium">
            {t(`signals.sieve.voice.${voiceOf(signal)}`)}
          </span>
          <span>
            {signal.issue ? (
              <BacklogFrom signal={{ ...signal, issue: signal.issue }} />
            ) : (
              placeOf(signal, t)
            )}
          </span>
          <span>{whenOf(signal, i18n.language)}</span>
          {signal.version && <span>{signal.version}</span>}
          {fresh && (
            <span className="font-medium text-blue">
              {t("signals.sieve.quoteNew")}
            </span>
          )}
        </span>
      </p>
    </div>
  );
}
