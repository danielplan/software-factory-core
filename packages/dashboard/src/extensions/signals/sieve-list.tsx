// The new signals as a plain list, as the agreed sketch draws it: in its
// top row Sieve, who can go through them, with Go through them; while it
// reads them, it says so. After the first time, the same box above the
// things holds only the ones that came in since. Each signal: the persona's face, their name and
// the signal's type, what they said, and where it happened.

import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { agoOf, stepWords, whoOf } from "@/lib/signals-view";

import {
  BacklogFrom,
  issueWords,
  PersonaOf,
  PillButton,
  SieveFace,
  TypeWord,
} from "./sieve-bits";

const PANEL = "overflow-hidden rounded-[16px] border border-border bg-panel";
const TOP = "flex items-center gap-[14px] border-b border-line-soft px-5 py-4";

export function PlainList({
  signals,
  reading,
  now,
  since = false,
  onGo,
}: Readonly<{
  signals: SignalRow[];
  reading: boolean;
  now: Date;
  // Only the ones since Sieve went through them, above the things.
  since?: boolean;
  onGo: () => unknown;
}>) {
  const t = useTranslation().t;
  const count = signals.length;
  return (
    <div className={since ? `${PANEL} mb-4` : PANEL}>
      {reading ? (
        <div
          aria-live="polite"
          className={`${TOP} text-[13.5px] text-[#3a4050]`}
        >
          <SieveFace />
          <span>
            {since
              ? t("signals.sieve.readingNew", { count })
              : t("signals.sieve.reading")}
            <Dots />
          </span>
        </div>
      ) : (
        <div className={TOP}>
          <SieveFace />
          <p className="m-0 flex-1 text-[13.5px] text-[#3a4050]">
            <b className="font-semibold text-foreground">
              {since
                ? t("signals.sieve.count", { count })
                : t("signals.sieve.name")}
            </b>{" "}
            {since ? t("signals.sieve.since") : t("signals.sieve.invite")}
          </p>
          <PillButton dark onClick={onGo}>
            {since
              ? t("signals.sieve.goNew", { count })
              : t("signals.sieve.go")}
          </PillButton>
        </div>
      )}
      <div className="divide-y divide-line-soft">
        {signals.map((signal) => (
          <Row key={signal.id} signal={signal} now={now} />
        ))}
      </div>
    </div>
  );
}

function Dots() {
  return (
    <span aria-hidden>
      {[0, 150, 300].map((delay) => (
        <i
          key={delay}
          style={{ animationDelay: `${String(delay)}ms` }}
          className="ml-[3px] inline-block size-[5px] animate-reading rounded-full bg-[#a9b6d8]"
        />
      ))}
    </span>
  );
}

function Row({ signal, now }: Readonly<{ signal: SignalRow; now: Date }>) {
  const t = useTranslation().t;
  const issue = issueWords(signal);
  return (
    <div className="flex items-start gap-3 px-5 py-[14px]">
      <PersonaOf signal={signal} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          {signal.issue ? (
            <BacklogFrom signal={{ ...signal, issue: signal.issue }} />
          ) : (
            whoOf(signal, t)
          )}{" "}
          <TypeWord type={signal.type} />
        </div>
        {issue ? (
          <>
            <p className="mt-0.5 mb-0 text-[14px] leading-[1.45] font-medium break-words text-foreground">
              {issue.title}
            </p>
            {issue.text && (
              <p className="mt-0.5 mb-0 line-clamp-3 text-[13.5px] leading-[1.45] break-words whitespace-pre-line text-[#3a4050]">
                {issue.text}
              </p>
            )}
          </>
        ) : (
          <p className="mt-0.5 mb-0 text-[14px] leading-[1.45] text-[#3a4050]">
            {signal.text}
          </p>
        )}
        <div className="mt-0.5 text-[12.5px] text-faint">
          {stepWords(signal, t) ?? agoOf(signal.at, now, t)}
        </div>
      </div>
    </div>
  );
}
