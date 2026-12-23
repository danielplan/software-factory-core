// A signal opened in place: its longer description (free text, written by
// Sieve from what was heard), then "What we heard": every quote word for
// word, each with the icon of where it came from, whose words it is (User
// words, Team note, Test finding, App event), where and when. Then what
// Sieve proposes (merge, split or rename, each with Yes and No: nothing
// changes until the team says Yes).

import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { SourceIcon } from "@/components/page-bits";
import { issueWords } from "@/lib/signals-view";

import { BacklogFrom, PillButton } from "./sieve-bits";
import { placeOf, voiceOf, whenOf } from "./thing-groups";
import { TryOutResult } from "./try-out-result";
import type { ThingActing } from "./use-thing-act";

export function ThingOpen({
  group,
  signals,
  acting,
}: Readonly<{
  group: SortGroup;
  signals: SignalRow[];
  // The row's own (use-thing-act.ts), so one press at a time.
  acting: ThingActing;
}>) {
  const t = useTranslation().t;
  const { busy, answer } = acting;
  return (
    <div className="grid gap-2 border-t border-line-soft px-4 py-3">
      <p className="m-0 text-[13px] break-words whitespace-pre-line">
        {group.detail || group.why}
      </p>
      {group.card !== null && (
        <p className="m-0 text-[13px] text-muted-foreground">
          {t("signals.sieve.alreadyOn", { number: group.card })}
        </p>
      )}
      <h3 className="m-0 mt-1 text-[12px] font-semibold text-label">
        {t("signals.sieve.whatWeHeard")}
      </h3>
      {signals.map((signal) => (
        <Quote
          key={signal.id}
          signal={signal}
          fresh={group.fresh.includes(signal.id)}
        />
      ))}
      {group.type === "bug" && <TryOutResult group={group} acting={acting} />}
      {group.proposals.map((one) => (
        <div
          key={one.id}
          className="mt-1 flex flex-wrap items-center gap-2.5 rounded-[12px] bg-wash px-[14px] py-2.5 text-[13.5px]"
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
      ))}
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
        “{issueWords(signal)?.title ?? signal.text}”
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
