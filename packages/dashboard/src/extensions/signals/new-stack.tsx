// What waits, as one stack: a card with two more peeking out behind it, so it
// reads as a pile, and nothing listed. In it: Sieve's face, how many new
// signals and interviews wait, and Go through them (the page's blue button).

import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { cn } from "@/lib/utils";

import { PillButton, SieveFace } from "./sieve-bits";

const CARD = "rounded-[14px] border border-border bg-panel";

export function NewStack({
  signals,
  texts,
  onGo,
}: Readonly<{
  signals: SignalRow[];
  texts: number;
  onGo: () => unknown;
}>) {
  const t = useTranslation().t;
  // What was said in an interview counts with its interview.
  const single = signals.filter((one) => !one.interview).length;
  const words = [
    single ? t("signals.sieve.newSignals", { count: single }) : "",
    texts ? t("signals.sieve.newTexts", { count: texts }) : "",
  ].filter(Boolean);
  return (
    <section
      aria-label={t("signals.newSignals")}
      className="relative mb-2 pb-[18px] motion-safe:animate-thing-in"
    >
      <span
        aria-hidden
        className={cn(CARD, "absolute inset-x-6 top-5 bottom-0")}
      />
      <span
        aria-hidden
        className={cn(CARD, "absolute inset-x-3 top-2 bottom-[9px]")}
      />
      <div className={cn(CARD, "relative flex items-center gap-3 px-4 py-3")}>
        <SieveFace />
        <p className="m-0 min-w-0 flex-1 text-[14px] font-medium">
          {words.join(t("signals.sieve.and"))}
        </p>
        <PillButton tone="blue" onClick={onGo}>
          <Play aria-hidden className="size-3.5" />
          {t("signals.sieve.go")}
        </PillButton>
      </div>
    </section>
  );
}
