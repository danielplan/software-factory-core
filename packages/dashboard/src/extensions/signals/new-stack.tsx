// The new signals, as one stack: a card with two more peeking out behind it,
// so it reads as a pile, and nothing listed. In it: Sieve's face, how many
// new signals there are, small round icons of where they came from, and
// Go through them (the page's blue button). While Sieve reads, the count and
// the button give way to "Sieve is reading…", the two cards behind slide out
// and back in turn and a soft light sweeps over the front one (motion.css).
// The same stack shows above the sorted things for the signals that arrived
// after a sort.

import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { SourceIcon } from "@/components/page-bits";
import { cn } from "@/lib/utils";

import { PillButton, SieveFace } from "./sieve-bits";
import { sourcesOf } from "./thing-groups";

const CARD = "rounded-[14px] border border-border bg-panel";

export function NewStack({
  signals,
  reading,
  onGo,
}: Readonly<{
  signals: SignalRow[];
  reading: boolean;
  onGo: () => unknown;
}>) {
  const t = useTranslation().t;
  return (
    <section
      aria-label={t("signals.newSignals")}
      className="relative mb-5 pb-[18px] animate-thing-in"
    >
      <span
        aria-hidden
        className={cn(
          CARD,
          "absolute inset-x-6 top-5 bottom-0 shadow-[0_1px_2px_rgba(20,24,40,0.06)]",
          reading && "animate-stack-back-b",
        )}
      />
      <span
        aria-hidden
        className={cn(
          CARD,
          "absolute inset-x-3 top-2 bottom-[9px] shadow-[0_1px_2px_rgba(20,24,40,0.06)]",
          reading && "animate-stack-back-a",
        )}
      />
      <div
        className={cn(
          CARD,
          "relative flex items-center gap-3 overflow-hidden px-4 py-3",
        )}
      >
        {reading && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 animate-stack-sweep bg-gradient-to-r from-transparent via-blue/10 to-transparent"
          />
        )}
        <SieveFace />
        {reading ? (
          <p
            aria-live="polite"
            className="relative m-0 min-w-0 flex-1 text-[13.5px] text-muted-foreground"
          >
            {t("signals.sieve.reading")}
          </p>
        ) : (
          <p className="m-0 min-w-0 flex-1 text-[14px] font-medium">
            {t("signals.sieve.newSignals", { count: signals.length })}
          </p>
        )}
        <span className="relative flex flex-none items-center">
          {sourcesOf(signals)
            .slice(0, 5)
            .map((source) => (
              <span
                key={source}
                className="-ml-1.5 flex rounded-full ring-2 ring-panel first:ml-0"
              >
                <SourceIcon source={source} size={22} />
              </span>
            ))}
        </span>
        {!reading && (
          <PillButton tone="blue" onClick={onGo}>
            <Play aria-hidden className="size-3.5" />
            {t("signals.sieve.go")}
          </PillButton>
        )}
      </div>
    </section>
  );
}
